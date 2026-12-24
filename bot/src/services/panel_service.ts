import { setTimeout as sleep } from 'node:timers/promises'
import { ApiError } from '../clients/stats_api.js'
import type { Language } from '../i18n/index.js'
import type { Panel } from '../models/panel.js'
import type { ServerOverview } from '../models/server.js'
import type { PanelRepository } from '../repositories/panel_repository.js'
import type { GuildService } from './guild_service.js'
import type { ServerService } from './server_service.js'

export const MAX_PANELS_PER_GUILD = 5

// Two API reads per server: this stays under the public rate limits.
const DELAY_BETWEEN_SERVERS_MS = 2500

export interface PanelPublisher {
  /** A null overview means the server is no longer listed. */
  publish(
    panel: Panel,
    language: Language,
    overview: ServerOverview | null
  ): Promise<'published' | 'missing'>
}

export class PanelService {
  constructor(
    private readonly panels: PanelRepository,
    private readonly guilds: GuildService,
    private readonly servers: ServerService,
    private readonly publisher: PanelPublisher,
    private readonly delayMs = DELAY_BETWEEN_SERVERS_MS
  ) {}

  async isFull(guildId: string) {
    return (await this.panels.findByGuild(guildId)).length >= MAX_PANELS_PER_GUILD
  }

  add(panel: Panel) {
    return this.panels.create(panel)
  }

  removeAll(guildId: string) {
    return this.panels.deleteByGuild(guildId)
  }

  async refresh() {
    const byServer = Map.groupBy(await this.panels.all(), (panel) => panel.serverId)

    for (const [serverId, panels] of byServer) {
      try {
        await this.refreshServer(serverId, panels)
      } catch (error) {
        console.warn(`Server ${serverId} not refreshed:`, error)
      }
      await sleep(this.delayMs)
    }
  }

  private async refreshServer(serverId: number, panels: Panel[]) {
    const overview = await this.servers.overview(serverId).catch((error) => {
      if (error instanceof ApiError && error.isGone) return null
      throw error
    })

    for (const panel of panels) {
      const language = await this.guilds.language(panel.guildId)
      const outcome = await this.publisher.publish(panel, language, overview)
      if (outcome === 'missing') await this.panels.delete(panel.messageId)
    }
  }
}
