import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { loadConfig } from '../src/config.js'
import { Store } from '../src/store.js'

process.env.DISCORD_BOT_TOKEN ||= 'test'
const store = await Store.connect(loadConfig().database)
const guilds = [`test-a-${process.pid}`, `test-b-${process.pid}`]

after(async () => {
  for (const guild of guilds) await store.removeGuild(guild)
  await store.close()
})

test('keeps settings and panels separate for each guild', async () => {
  const [a, b] = guilds
  await store.setServer(a, 1)
  await store.setLanguage(a, 'fr')
  await store.setServer(b, 2)
  await store.addPanel({ guildId: a, channelId: 'c1', messageId: `${a}-m`, serverId: 1 })
  await store.addPanel({ guildId: b, channelId: 'c2', messageId: `${b}-m`, serverId: 2 })

  assert.deepEqual(await store.settings(a), { language: 'fr', serverId: 1 })
  assert.deepEqual(await store.settings(b), { language: null, serverId: 2 })

  await store.removeGuild(a)

  assert.deepEqual(await store.settings(a), { language: null, serverId: null })
  assert.deepEqual(await store.panels(a), [])
  assert.equal((await store.panels(b)).length, 1)
})
