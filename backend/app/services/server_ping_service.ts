import type Server from '#models/server'
import DuplicateDetectionService from '#services/duplicate_detection_service'
import { storeFaviconIfChanged } from '#services/server_favicon'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import type { NormalizedPing } from '../../minecraft-ping/minecraft_ping.js'

export type ServerStatRow = {
  server_id: number
  player_count: number | null
  max_count: number | null
  created_at: Date
}

const CADENCE = {
  hot: { minutes: 5 },
  normal: { minutes: 10 },
  recentFailure: { minutes: 10 },
  cold: { minutes: 30 },
  dead: { hours: 6 },
}
const HOT_THRESHOLD_PLAYERS = 100

export default class ServerPingService {
  static computeNextPingAt(server: Server, success: boolean): DateTime {
    const now = DateTime.now()

    if (success) {
      const isHot = (server.lastPlayerCount ?? 0) > HOT_THRESHOLD_PLAYERS
      return now.plus(isHot ? CADENCE.hot : CADENCE.normal)
    }

    if (!server.lastStatsAt) return now.plus(CADENCE.cold)

    const hoursSince = now.diff(server.lastStatsAt, 'hours').hours
    if (hoursSince < 1) return now.plus(CADENCE.recentFailure)
    if (hoursSince < 6) return now.plus(CADENCE.cold)
    return now.plus(CADENCE.dead)
  }

  /**
   * Applique le résultat d'un ping (null = échec) au serveur et planifie le suivant.
   * Mute le serveur sans le sauvegarder : l'appelant persiste.
   * `refreshEndpoint` re-résout l'endpoint DNS, réservé au balayage 6 h.
   */
  static async applyPing(
    server: Server,
    ping: NormalizedPing | null,
    createdAt: Date,
    refreshEndpoint = false
  ): Promise<ServerStatRow> {
    if (ping) await this.applySuccess(server, ping, createdAt, refreshEndpoint)

    server.nextPingAt = this.computeNextPingAt(server, ping !== null)

    return {
      server_id: server.id,
      player_count: ping?.players?.online ?? null,
      max_count: ping?.players?.max ?? null,
      created_at: createdAt,
    }
  }

  static async storeStats(rows: ServerStatRow[]): Promise<void> {
    if (rows.length === 0) return
    await db.table('server_stats').multiInsert(rows).onConflict().ignore()
  }

  private static async applySuccess(
    server: Server,
    ping: NormalizedPing,
    createdAt: Date,
    refreshEndpoint: boolean
  ): Promise<void> {
    const at = DateTime.fromJSDate(createdAt)
    const online = ping.players?.online ?? 0

    await storeFaviconIfChanged(server, ping.favicon)

    if (ping.version) server.version = ping.version.name
    server.lastPlayerCount = online
    server.lastMaxCount = ping.players?.max ?? 0
    server.lastStatsAt = at
    server.lastOnlineAt = at

    if (online > (server.peakPlayerCount ?? 0)) {
      server.peakPlayerCount = online
      server.peakPlayerAt = at
    }

    server.motdHash = DuplicateDetectionService.hashMotd(ping.description)
    if (refreshEndpoint) {
      server.resolvedEndpoint = await DuplicateDetectionService.resolveEndpoint(
        server.address,
        server.port
      )
    }
  }
}
