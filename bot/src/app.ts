import { CardRenderer } from './clients/card_renderer.js'
import { StatsApi } from './clients/stats_api.js'
import { loadConfig } from './config.js'
import { connectDatabase } from './database/database.js'
import { createClient, registerEvents } from './discord/client.js'
import { createPanelPublisher } from './discord/panel_publisher.js'
import { GuildSettingsRepository } from './repositories/guild_settings_repository.js'
import { PanelRepository } from './repositories/panel_repository.js'
import { GuildService } from './services/guild_service.js'
import { PanelService } from './services/panel_service.js'
import { ServerService } from './services/server_service.js'

export async function start() {
  const config = loadConfig()
  const database = await connectDatabase(config.database)
  const client = createClient()

  const panelRepository = new PanelRepository(database)
  const guilds = new GuildService(new GuildSettingsRepository(database), panelRepository)
  const servers = new ServerService(new StatsApi(config.apiUrl))
  const cards = new CardRenderer(config.renderer)
  const panels = new PanelService(
    panelRepository,
    guilds,
    servers,
    createPanelPublisher(client, config, cards)
  )
  registerEvents(client, { links: config, guilds, servers, panels, cards })

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      Promise.allSettled([client.destroy(), database.end()]).then(() => process.exit(0))
    })
  }

  await client.login(config.token)
}
