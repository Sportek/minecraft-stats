import { Client, Events, GatewayIntentBits } from 'discord.js'
import { loadConfig } from './config.js'
import { applyLayout } from './guild_layout.js'

const guildId = process.argv[2]
if (!guildId) throw new Error('Usage: yarn setup:guild <guild id>')

const client = new Client({ intents: [GatewayIntentBits.Guilds] })

client.once(Events.ClientReady, async () => {
  try {
    await applyLayout(await client.guilds.fetch(guildId))
    console.log('Roles and channels are in place.')
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  }
  await client.destroy()
})

await client.login(loadConfig().token)
