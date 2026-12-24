import { Client, Events, GatewayIntentBits, Options } from 'discord.js'
import { StatsApi } from './api.js'
import { commandData } from './commands/index.js'
import { loadConfig } from './config.js'
import { toLanguage } from './i18n.js'
import { handleInteraction } from './interactions.js'
import { startPanelRefresh } from './panels.js'
import { Store } from './store.js'

const config = loadConfig()
const api = new StatsApi(config.apiUrl)
const store = new Store(config.databasePath)

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  shards: 'auto',
  allowedMentions: { parse: [] },
  makeCache: Options.cacheWithLimits({ ...Options.DefaultMakeCacheSettings, MessageManager: 0 }),
})

client.once(Events.ClientReady, async (ready) => {
  await ready.application.commands.set(commandData)
  startPanelRefresh({ client, config, api, store })
  console.log(`Connected as ${ready.user.tag} on ${ready.guilds.cache.size} guild(s)`)
})

client.on(Events.InteractionCreate, (interaction) => {
  handleInteraction(interaction, { config, api, store }).catch((error) =>
    console.error('Interaction failed:', error)
  )
})

client.on(Events.GuildCreate, (guild) => {
  if (!store.settings(guild.id).language) {
    store.setLanguage(guild.id, toLanguage(guild.preferredLocale))
  }
})
client.on(Events.GuildDelete, (guild) => store.removeGuild(guild.id))
client.on(Events.Error, (error) => console.error('Discord client error:', error))

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    client.destroy().finally(() => process.exit(0))
  })
}

await client.login(config.token)
