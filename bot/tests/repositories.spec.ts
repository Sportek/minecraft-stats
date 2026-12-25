import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { loadConfig } from '../src/config.js'
import { connectDatabase } from '../src/database/database.js'
import { AlertRepository } from '../src/repositories/alert_repository.js'
import { GuildSettingsRepository } from '../src/repositories/guild_settings_repository.js'
import { PanelRepository } from '../src/repositories/panel_repository.js'
import { WeeklyRepository } from '../src/repositories/weekly_repository.js'
import { GuildService } from '../src/services/guild_service.js'

process.env.DISCORD_BOT_TOKEN ||= 'test'
const database = await connectDatabase(loadConfig().database)
const panels = new PanelRepository(database)
const alerts = new AlertRepository(database)
const guilds = new GuildService(new GuildSettingsRepository(database), panels, alerts, new WeeklyRepository(database))
const [a, b] = [`test-a-${process.pid}`, `test-b-${process.pid}`]

after(async () => {
  await guilds.forget(a)
  await guilds.forget(b)
  await database.end()
})

test('answers in the member language unless the guild forces its own', async () => {
  await guilds.setLanguage(a, 'es')
  assert.equal(await guilds.replyLanguage(a, 'fr'), 'fr')

  await guilds.setLanguage(a, 'es', true)
  assert.equal(await guilds.replyLanguage(a, 'fr'), 'es')

  await guilds.forget(a)
})

test('keeps settings and panels separate for each guild', async () => {
  await guilds.setDefaultServer(a, 1)
  await guilds.setLanguage(a, 'fr')
  await guilds.setDefaultServer(b, 2)
  await panels.create({ guildId: a, channelId: 'c1', messageId: `${a}-m`, serverId: 1 })
  await panels.create({ guildId: b, channelId: 'c2', messageId: `${b}-m`, serverId: 2 })

  assert.equal(await guilds.language(a), 'fr')
  assert.equal(await guilds.language(b), 'en')
  assert.equal(await guilds.defaultServerId(b), 2)

  await guilds.forget(a)

  assert.equal(await guilds.defaultServerId(a), null)
  assert.deepEqual(await panels.findByGuild(a), [])
  assert.equal((await panels.findByGuild(b)).length, 1)
})

test('moves an alert to its latest channel and forgets it with the guild', async () => {
  const alert = { guildId: a, serverId: 1, online: true, peak: 10, recordAlertedAt: null }
  await alerts.save({ ...alert, channelId: 'c1' })
  await alerts.save({ ...alert, channelId: 'c2' })

  assert.deepEqual(await alerts.findByGuild(a), [{ ...alert, channelId: 'c2' }])

  await guilds.forget(a)

  assert.deepEqual(await alerts.findByGuild(a), [])
})
