import ServerVote from '#models/server_vote'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'

interface VoterIdentity {
  visitorPk: number | null
  ipHash: string | null
  // `null` côté `status` (le pseudo n'est pas encore connu) ; toujours renseigné au vote.
  username: string | null
}

interface CooldownResult {
  allowed: boolean
  nextVoteAt: DateTime | null
}

interface RecordInput extends VoterIdentity {
  // Au vote, le pseudo est toujours renseigné (resserre le `string | null` hérité).
  username: string
  serverId: number
  userId: number | null
  mojangUuid: string | null
  country: string | null
}

type RecordResult =
  | { recorded: true; voteCount: number; voteId: number }
  | { recorded: false; nextVoteAt: DateTime | null }

/**
 * Logique métier du vote de serveur : anti-triche par fenêtre glissante (visiteur
 * tracké OU empreinte IP OU pseudo) et enregistrement transactionnel avec
 * incrément du compteur dénormalisé.
 */
export default class VoteService {
  // Un même votant ne peut voter qu'une fois par serveur toutes les 90 minutes.
  static readonly COOLDOWN_MINUTES = 90
  static readonly RETENTION_DAYS = 90

  /**
   * Retire des vieux votes tout ce qui désigne le votant (RGPD / Loi 25). La ligne
   * reste, avec sa date et son pays, pour les décomptes par serveur.
   */
  static async anonymizeExpired(): Promise<number> {
    const [anonymized] = await ServerVote.query()
      .where('created_at', '<', DateTime.now().minus({ days: this.RETENTION_DAYS }).toSQL())
      .whereNot('username', '')
      .update({ username: '', mojang_uuid: null, ip_hash: null, visitor_id: null, user_id: null })

    return Number(anonymized)
  }

  /** Bloque le votant si un vote des 90 dernières minutes partage son visiteur, son réseau ou son pseudo. */
  static async checkCooldown(
    serverId: number,
    voter: VoterIdentity,
    client?: TransactionClientContract
  ): Promise<CooldownResult> {
    const blockedUntil = await this.cooldownEnd(serverId, voter, client)

    return { allowed: blockedUntil === null, nextVoteAt: blockedUntil }
  }

  private static async cooldownEnd(
    serverId: number,
    { visitorPk, ipHash, username }: VoterIdentity,
    client?: TransactionClientContract
  ): Promise<DateTime | null> {
    // Sans aucun identifiant, il n'y a rien à bloquer (ne peut pas arriver au vote,
    // possible sur `status` avant tout tracking).
    if (visitorPk === null && ipHash === null && username === null) {
      return null
    }

    const threshold = DateTime.now().minus({ minutes: this.COOLDOWN_MINUTES })

    const lastVote = await ServerVote.query({ client })
      .where('server_id', serverId)
      .where('created_at', '>=', threshold.toSQL())
      .where((sub) => {
        // Les pseudos Minecraft sont uniques sans tenir compte de la casse :
        // comparer en LOWER() empêche de contourner ce volet via Notch/notch.
        if (username !== null) sub.orWhereRaw('LOWER(username) = ?', [username.toLowerCase()])
        if (visitorPk !== null) sub.orWhere('visitor_id', visitorPk)
        if (ipHash !== null) sub.orWhere('ip_hash', ipHash)
      })
      .orderBy('created_at', 'desc')
      .first()

    return lastVote?.createdAt.plus({ minutes: this.COOLDOWN_MINUTES }) ?? null
  }

  /** Dernier vote valide de la fenêtre de 90 minutes pour ce pseudo ou ce réseau. */
  static async findRecentVote(
    serverId: number,
    { username, ipHash }: { username: string | null; ipHash: string | null }
  ): Promise<ServerVote | null> {
    if (username === null && ipHash === null) return null

    return ServerVote.query()
      .where('server_id', serverId)
      .whereNull('invalidated_at')
      .where('created_at', '>=', DateTime.now().minus({ minutes: this.COOLDOWN_MINUTES }).toSQL())
      .where((sub) => {
        if (username !== null) sub.orWhereRaw('LOWER(username) = ?', [username.toLowerCase()])
        if (ipHash !== null) sub.orWhere('ip_hash', ipHash)
      })
      .orderBy('created_at', 'desc')
      .first()
  }

  /**
   * Nombre de votes reçus par un serveur depuis le début du mois courant (base du
   * classement mensuel). Renvoyé à l'UI pour afficher « X votes ce mois-ci ».
   */
  static async monthlyCount(serverId: number): Promise<number> {
    const startOfMonth = DateTime.now().startOf('month')
    const result = await ServerVote.query()
      .where('server_id', serverId)
      .whereNull('invalidated_at')
      .where('created_at', '>=', startOfMonth.toSQL())
      .count('* as total')

    return Number(result[0].$extras.total)
  }

  static async topVoters(serverId: number, limit = 10) {
    const rows = await ServerVote.query()
      .where('server_id', serverId)
      .whereNull('invalidated_at')
      .whereNot('username', '')
      .where('created_at', '>=', DateTime.now().startOf('month').toSQL())
      .select(
        db.raw('(array_agg(username order by created_at desc))[1] as username'),
        db.raw('count(*) as total')
      )
      .groupByRaw('lower(username)')
      .orderByRaw('total desc, max(created_at) asc')
      .limit(limit)

    return rows.map((row) => ({ username: row.username, votes: Number(row.$extras.total) }))
  }

  /**
   * Enregistre le vote et incrémente `servers.vote_count` de façon atomique.
   * Le cooldown est re-vérifié dans la transaction, après un verrou sur la ligne
   * serveur : le check du contrôleur seul est un check-then-insert non atomique,
   * des requêtes parallèles pourraient toutes le passer avant le premier insert.
   */
  static async record(input: RecordInput): Promise<RecordResult> {
    return db.transaction(async (trx) => {
      // Sérialise les votes concurrents d'un même serveur : le second attend le
      // commit du premier et son re-check voit alors le vote fraîchement inséré.
      await trx.from('servers').where('id', input.serverId).forUpdate().select('id')

      const cooldown = await this.checkCooldown(input.serverId, input, trx)
      if (!cooldown.allowed) {
        return { recorded: false as const, nextVoteAt: cooldown.nextVoteAt }
      }

      const vote = await ServerVote.create(
        {
          serverId: input.serverId,
          visitorId: input.visitorPk,
          userId: input.userId,
          username: input.username,
          mojangUuid: input.mojangUuid,
          ipHash: input.ipHash,
          country: input.country,
        },
        { client: trx }
      )

      const [row] = await trx
        .from('servers')
        .where('id', input.serverId)
        .increment('vote_count', 1)
        .returning('vote_count')

      return { recorded: true as const, voteCount: Number(row.vote_count), voteId: vote.id }
    })
  }
}
