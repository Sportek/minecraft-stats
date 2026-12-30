import ServerVote from '#models/server_vote'
import CacheService from '#services/cache_service'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

export interface VoteSelection {
  serverId: number
  day: string
  network?: string
  voteIds?: number[]
}

const DAY_SQL = `(server_votes.created_at AT TIME ZONE 'UTC')::date`

export default class VoteModerationService {
  static readonly WINDOW_DAYS = 14
  static readonly BASELINE_DAYS = 30
  static readonly SPIKE_MIN_VOTES = 10
  static readonly SPIKE_FACTOR = 3
  static readonly DAY_VOTES_LIMIT = 500

  /**
   * Une ligne par serveur et par jour (UTC) sur les derniers jours, comparée à la
   * moyenne quotidienne du serveur sur les 30 jours qui précèdent ce jour.
   */
  static async listDays() {
    const today = DateTime.utc().startOf('day')
    const since = today.minus({ days: this.WINDOW_DAYS - 1 })

    const { rows } = await db.rawQuery(
      `WITH daily AS (
         SELECT server_id, ${DAY_SQL} AS day, ip_hash, count(*) AS votes,
                count(invalidated_at) AS invalidated
         FROM server_votes
         WHERE created_at >= :baselineSince
         GROUP BY server_id, day, ip_hash
       ), days AS (
         SELECT server_id, day, sum(votes) AS votes, sum(invalidated) AS invalidated,
                count(ip_hash) AS networks, max(votes) AS top_network_votes
         FROM daily
         GROUP BY server_id, day
       )
       SELECT d.server_id, s.name AS server_name, to_char(d.day, 'YYYY-MM-DD') AS day,
              d.votes, d.invalidated, d.networks, d.top_network_votes,
              COALESCE((
                SELECT sum(p.votes) FROM days p
                WHERE p.server_id = d.server_id
                  AND p.day < d.day AND p.day >= d.day - :baselineDays::int
              ), 0) / :baselineDays::numeric AS average
       FROM days d
       JOIN servers s ON s.id = d.server_id
       WHERE d.day >= :since::date`,
      {
        baselineSince: since.minus({ days: this.BASELINE_DAYS }).toISO(),
        baselineDays: this.BASELINE_DAYS,
        since: since.toISODate(),
      }
    )

    return rows
      .map((row: Record<string, string>) => {
        const votes = Number(row.votes)
        const average = Math.round(Number(row.average) * 10) / 10
        return {
          serverId: Number(row.server_id),
          serverName: row.server_name,
          day: row.day,
          votes,
          invalidated: Number(row.invalidated),
          networks: Number(row.networks),
          topNetworkVotes: Number(row.top_network_votes),
          average,
          isSpike: votes >= this.SPIKE_MIN_VOTES && votes >= average * this.SPIKE_FACTOR,
        }
      })
      .sort(
        (a: { isSpike: boolean; votes: number }, b: { isSpike: boolean; votes: number }) =>
          Number(b.isSpike) - Number(a.isSpike) || b.votes - a.votes
      )
  }

  static async listVotes(serverId: number, day: string) {
    const votes = await this.query({ serverId, day })
      .orderBy('created_at', 'desc')
      .limit(this.DAY_VOTES_LIMIT)

    return votes.map((vote) => ({
      id: vote.id,
      username: vote.username,
      country: vote.country,
      network: vote.ipHash,
      createdAt: vote.createdAt.toISO(),
      invalidatedAt: vote.invalidatedAt?.toISO() ?? null,
    }))
  }

  /** Annule ou rétablit les votes visés et ajuste `servers.vote_count` d'autant. */
  static async setInvalidated(selection: VoteSelection, invalidated: boolean): Promise<number> {
    const changed = await db.transaction(async (trx) => {
      await trx.from('servers').where('id', selection.serverId).forUpdate().select('id')

      const query = this.query(selection).useTransaction(trx)
      if (invalidated) query.whereNull('invalidated_at')
      else query.whereNotNull('invalidated_at')

      const votes = await query.select('id')
      const ids = votes.map((vote) => vote.id)
      if (ids.length === 0) return 0

      await ServerVote.query({ client: trx })
        .whereIn('id', ids)
        .update({ invalidated_at: invalidated ? DateTime.now().toSQL() : null })
      await trx
        .from('servers')
        .where('id', selection.serverId)
        .increment('vote_count', invalidated ? -ids.length : ids.length)

      return ids.length
    })

    await CacheService.invalidate(CacheService.serverKey(selection.serverId))
    await CacheService.invalidate(CacheService.ranksKey(selection.serverId))
    await CacheService.invalidate(CacheService.SERVERS_LIST_KEY)

    return changed
  }

  private static query({ serverId, day, network, voteIds }: VoteSelection) {
    const query = ServerVote.query().where('server_id', serverId).whereRaw(`${DAY_SQL} = ?`, [day])
    if (network) query.where('ip_hash', network)
    if (voteIds) query.whereIn('id', voteIds)
    return query
  }
}
