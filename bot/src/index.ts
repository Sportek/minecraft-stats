import { Client, Events, GatewayIntentBits, Options } from 'discord.js'
import { loadBanners } from './banners.js'
import { StatsApi } from './api.js'
import { commandData } from './commands/index.js'
import { loadConfig } from './config.js'
import { toLanguage } from './i18n/index.js'
import { handleInteraction } from './interactions.js'
import { startPanelRefresh } from './panels.js'
import { Store } from './store.js'

if (!process.env.DISCORD_BOT_TOKEN) {
  console.log('DISCORD_BOT_TOKEN is not set: the bot stays idle.')
  // Exiting would make the container restart in a loop.
  setInterval(() => {}, 60 * 60_000)
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => process.exit(0))
} else {
  await start()
}

async function start() {
  const config = loadConfig()
  const api = new StatsApi(config.apiUrl)
  const store = await Store.connect(config.database)

  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
    shards: 'auto',
    allowedMentions: { parse: [] },
    makeCache: Options.cacheWithLimits({ ...Options.DefaultMakeCacheSettings, MessageManager: 0 }),
  })

  client.once(Events.ClientReady, async (ready) => {
    await ready.application.commands.set(commandData)
    await loadBanners(config.websiteUrl)
    startPanelRefresh({ client, config, api, store })
    console.log(`Connected as ${ready.user.tag} on ${ready.guilds.cache.size} guild(s)`)
  })

  client.on(Events.InteractionCreate, (interaction) => {
    handleInteraction(interaction, { config, api, store }).catch((error) =>
      console.error('Interaction failed:', error)
    )
  })

  const rememberLanguage = async (guildId: string, locale: string) => {
    if (!(await store.settings(guildId)).language) {
      await store.setLanguage(guildId, toLanguage(locale))
    }
  }
  client.on(Events.GuildCreate, (guild) => {
    rememberLanguage(guild.id, guild.preferredLocale).catch((error) =>
      console.error('Guild not saved:', error)
    )
  })
  client.on(Events.GuildDelete, (guild) => {
    store.removeGuild(guild.id).catch((error) => console.error('Guild not removed:', error))
  })
  client.on(Events.Error, (error) => console.error('Discord client error:', error))

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      Promise.allSettled([client.destroy(), store.close()]).then(() => process.exit(0))
    })
  }

  await client.login(config.token)
}
