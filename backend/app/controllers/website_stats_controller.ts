import Server from '#models/server'
import LinkDirectoryService from '#services/link_directory_service'
import CacheService from '#services/cache_service'
import Database from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import { linkPagesEnabled } from '../constants/link_page.js'

// Un serveur compte comme "en ligne" si son dernier ping réussi date de moins de
// 30 min (même fenêtre que le dashboard et le classement). Au-delà, son
// last_player_count est considéré périmé et exclu du total "joueurs en ligne".
const ONLINE_WINDOW_MINUTES = 30

export default class WebsiteStatsController {
  /**
   * @getWebsiteStats
   * @operationId getWebsiteStats
   * @tag WEBSITE_STATS
   * @summary Global platform statistics
   * @description Returns aggregate statistics about the Minecraft Stats platform: `totalRecords` (rows in `server_stats`), `totalServers` (monitored servers), and `playersOnline` (sum of the last player count across servers pinged within the last 30 minutes), `totalVotes` (votes received by every listed server), `categoryCounts` (listed servers per category id) and `topCreator` (the listed creator page with the most views over the last 7 days, or null). All aggregation is done server-side. Publicly accessible.
   * @responseBody 200 - {"totalRecords": 1234567, "totalServers": 320, "playersOnline": 48210, "totalVotes": 9120, "categoryCounts": {"1": 409}, "topCreator": {"handle": "pixelia", "displayName": "Pixelia", "bio": "Builds", "avatarUrl": null, "locale": "fr", "listed": true, "updatedAt": "2026-12-30T12:00:00.000Z", "platforms": [], "links": [{"id": 1, "label": "Discord", "url": "https://discord.gg/abc", "platform": null}]}}
   */
  async index({ response }: HttpContext) {
    const stats = await CacheService.cacheOrFetch(CacheService.WEBSITE_STATS_KEY, 300, async () => {
      const onlineSince = DateTime.now().minus({ minutes: ONLINE_WINDOW_MINUTES }).toSQL()

      const [recordsRow, serversRow, playersRow, votesRow, categoryRows, topCreator] =
        await Promise.all([
          // `totalRecords` est un compteur vitrine (« lignes de données ») affiché en
          // millions. Un COUNT(*) exact scanne toute la table time-series (plusieurs
          // secondes) ; on lit l'estimation du planner (reltuples, tenue à jour par
          // autovacuum) qui est quasi instantanée et suffisamment précise pour l'usage.
          Database.rawQuery(
            `SELECT reltuples::bigint AS total FROM pg_class WHERE oid = 'server_stats'::regclass`
          ),
          Server.query().count('* as total'),
          Server.query()
            .where('last_stats_at', '>=', onlineSince!)
            .sum('last_player_count as total'),
          Server.query().sum('vote_count as total'),
          Database.from('server_categories')
            .join('servers', 'servers.id', 'server_categories.server_id')
            .whereNull('servers.hidden_at')
            .where('servers.moderation_status', 'approved')
            .select('server_categories.category_id')
            .countDistinct('server_categories.server_id as total')
            .groupBy('server_categories.category_id'),
          linkPagesEnabled() ? LinkDirectoryService.mostViewed(7) : null,
        ])

      // reltuples vaut -1 tant qu'aucun ANALYZE n'a tourné (table fraîche) : on
      // clampe à 0 pour ne jamais renvoyer un total négatif.
      const estimatedRecords = Number(recordsRow.rows[0]?.total ?? 0)

      return {
        totalRecords: Math.max(0, estimatedRecords),
        totalServers: Number(serversRow[0].$extras.total),
        playersOnline: Number(playersRow[0].$extras.total ?? 0),
        totalVotes: Number(votesRow[0].$extras.total ?? 0),
        categoryCounts: Object.fromEntries(
          categoryRows.map((row) => [row.category_id, Number(row.total)])
        ),
        topCreator,
      }
    })

    return response.json(stats)
  }
}
