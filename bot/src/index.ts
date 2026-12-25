import { start } from './app.js'

if (process.env.DISCORD_BOT_TOKEN) {
  await start()
} else {
  console.log('DISCORD_BOT_TOKEN is not set: the bot stays idle.')
  // Exiting would make the container restart in a loop.
  setInterval(() => {}, 60 * 60_000)
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => process.exit(0))
}
