import { Client, Events, GatewayIntentBits, Options } from 'discord.js'
import { commandData } from '../controllers/index.js'
import type { AppContext } from '../controllers/types.js'
import { scheduleJobs } from '../jobs/scheduler.js'
import { loadBanners } from '../views/banners.js'
import { handleInteraction } from './interaction_router.js'

export const createClient = () =>
  new Client({
    intents: [GatewayIntentBits.Guilds],
    shards: 'auto',
    allowedMentions: { parse: [] },
    makeCache: Options.cacheWithLimits({ ...Options.DefaultMakeCacheSettings, MessageManager: 0 }),
  })

export function registerEvents(client: Client, context: AppContext) {
  const { guilds, panels, alerts, reminders, weekly } = context

  client.once(Events.ClientReady, async (ready) => {
    await ready.application.commands.set(commandData)
    await loadBanners(context.links.websiteUrl)
    scheduleJobs(panels, alerts, reminders, weekly)
    console.log(`Connected as ${ready.user.tag} on ${ready.guilds.cache.size} guild(s)`)
  })
  client.on(Events.InteractionCreate, (interaction) => {
    handleInteraction(interaction, context).catch((error) =>
      console.error('Interaction failed:', error)
    )
  })
  client.on(Events.GuildCreate, (guild) => {
    guilds
      .welcome(guild.id, guild.preferredLocale)
      .catch((error) => console.error('Guild not saved:', error))
  })
  client.on(Events.GuildDelete, (guild) => {
    guilds.forget(guild.id).catch((error) => console.error('Guild not removed:', error))
  })
  client.on(Events.Error, (error) => console.error('Discord client error:', error))
}
