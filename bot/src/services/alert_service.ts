import { setTimeout as sleep } from 'node:timers/promises'
import { ApiError } from '../clients/stats_api.js'
import type { Language } from '../i18n/index.js'
import type { Alert, AlertEvent, AlertState } from '../models/alert.js'
import { isOnline, type Server } from '../models/server.js'
import type { AlertRepository } from '../repositories/alert_repository.js'
import type { GuildService } from './guild_service.js'
import type { ServerService } from './server_service.js'

export const MAX_ALERTS_PER_GUILD = 10

// A growing server can beat its record at every ping.
const RECORD_COOLDOWN_MS = 12 * 60 * 60_000
const DELAY_BETWEEN_SERVERS_MS = 1500

export interface AlertPublisher {
  publish(
    alert: Alert,
    language: Language,
    server: Server,
    event: AlertEvent
  ): Promise<'published' | 'missing' | 'failed'>
}

export function detectEvents(state: AlertState, server: Server, now = new Date()) {
  const online = isOnline(server.lastStatsAt, now.getTime())
  const peak = Math.max(state.peak, server.peakPlayerCount ?? 0)
  const events: AlertEvent[] = []
  if (online !== state.online) events.push(online ? 'online' : 'offline')

  const lastAlert = state.recordAlertedAt?.getTime() ?? 0
  const isRecord = peak > state.peak && now.getTime() - lastAlert >= RECORD_COOLDOWN_MS
  if (isRecord) events.push('record')

  const recordAlertedAt = isRecord ? now : state.recordAlertedAt
  return { events, state: { online, peak, recordAlertedAt } }
}

export class AlertService {
  constructor(
    private readonly alerts: AlertRepository,
    private readonly guilds: GuildService,
    private readonly servers: ServerService,
    private readonly publisher: AlertPublisher,
    private readonly delayMs = DELAY_BETWEEN_SERVERS_MS
  ) {}

  async isFull(guildId: string, serverId: number) {
    const existing = await this.alerts.findByGuild(guildId)
    return (
      existing.length >= MAX_ALERTS_PER_GUILD &&
      !existing.some((alert) => alert.serverId === serverId)
    )
  }

  subscribe(guildId: string, channelId: string, server: Server) {
    return this.alerts.save({
      guildId,
      channelId,
      serverId: server.id,
      online: isOnline(server.lastStatsAt),
      peak: server.peakPlayerCount ?? 0,
      recordAlertedAt: null,
    })
  }

  removeAll(guildId: string) {
    return this.alerts.deleteByGuild(guildId)
  }

  async check() {
    const byServer = Map.groupBy(await this.alerts.all(), (alert) => alert.serverId)

    for (const [serverId, alerts] of byServer) {
      try {
        await this.checkServer(serverId, alerts)
      } catch (error) {
        console.warn(`Alerts of server ${serverId} not checked:`, error)
      }
      await sleep(this.delayMs)
    }
  }

  private async checkServer(serverId: number, alerts: Alert[]) {
    const server = await this.servers.find(serverId).catch((error) => {
      if (error instanceof ApiError && error.isGone) return null
      throw error
    })

    for (const alert of alerts) {
      if (server) await this.notify(alert, server)
      else await this.alerts.delete(alert)
    }
  }

  private async notify(alert: Alert, server: Server) {
    const { events, state } = detectEvents(alert, server)
    const language = await this.guilds.language(alert.guildId)

    for (const event of events) {
      const outcome = await this.publisher.publish(alert, language, server, event)
      if (outcome === 'missing') return this.alerts.delete(alert)
      // The stored state stays behind, so the next check tries again.
      if (outcome === 'failed') return
    }
    await this.alerts.save({ ...alert, ...state })
  }
}
