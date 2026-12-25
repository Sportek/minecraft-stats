import { CardRenderer } from './clients/card_renderer.js'
import { StatsApi } from './clients/stats_api.js'
import { loadConfig } from './config.js'
import { connectDatabase } from './database/database.js'
import { createAlertPublisher } from './discord/alert_publisher.js'
import { createClient, registerEvents } from './discord/client.js'
import { createReminderPublisher } from './discord/reminder_publisher.js'
import { createWeeklyPublisher } from './discord/weekly_publisher.js'
import { createPanelPublisher } from './discord/panel_publisher.js'
import { AlertRepository } from './repositories/alert_repository.js'
import { GuildSettingsRepository } from './repositories/guild_settings_repository.js'
import { PanelRepository } from './repositories/panel_repository.js'
import { ReminderRepository } from './repositories/reminder_repository.js'
import { ReminderService } from './services/reminder_service.js'
import { WeeklyRepository } from './repositories/weekly_repository.js'
import { WeeklyService } from './services/weekly_service.js'
import { AlertService } from './services/alert_service.js'
import { GuildService } from './services/guild_service.js'
import { PanelService } from './services/panel_service.js'
import { ServerService } from './services/server_service.js'

export async function start() {
  const config = loadConfig()
  const database = await connectDatabase(config.database)
  const client = createClient()

  const panelRepository = new PanelRepository(database)
  const alertRepository = new AlertRepository(database)
  const weeklyRepository = new WeeklyRepository(database)
  const guilds = new GuildService(
    new GuildSettingsRepository(database),
    panelRepository,
    alertRepository,
    weeklyRepository
  )
  const servers = new ServerService(new StatsApi(config.apiUrl, fetch, config.apiToken))
  const cards = new CardRenderer(config.renderer)
  const panels = new PanelService(
    panelRepository,
    guilds,
    servers,
    createPanelPublisher(client, config, cards)
  )
  const alerts = new AlertService(
    alertRepository,
    guilds,
    servers,
    createAlertPublisher(client, config, cards)
  )
  const reminders = new ReminderService(
    new ReminderRepository(database),
    servers,
    createReminderPublisher(client, config)
  )
  const weekly = new WeeklyService(
    weeklyRepository,
    guilds,
    createWeeklyPublisher(client, config, servers, cards)
  )
  registerEvents(client, { links: config, guilds, servers, panels, alerts, reminders, weekly, cards })

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      Promise.allSettled([client.destroy(), database.end()]).then(() => process.exit(0))
    })
  }

  await client.login(config.token)
}
