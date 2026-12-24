import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ServerDetails } from '../src/api.js'
import { commandData } from '../src/commands/index.js'
import { LANGUAGES, t } from '../src/i18n/index.js'
import { serverMessage, topMessage } from '../src/messages.js'

const config = {
  token: 'x',
  apiUrl: 'http://api',
  websiteUrl: 'https://site.test',
  assetsUrl: 'https://cdn.test',
  database: { host: 'db', port: 5432, user: 'u', password: 'p', database: 'd' },
}

const details = (lastStatsAt: string): ServerDetails => ({
  server: {
    id: 7,
    name: 'SkyMine',
    address: 'sky.example.com',
    port: 25566,
    type: 'java',
    imageUrl: '/images/servers/7',
    version: null,
    lastPlayerCount: 1200,
    lastMaxCount: 2000,
    lastStatsAt,
    peakPlayerCount: 3000,
    voteCount: 40,
  },
  growthStat: { weeklyGrowth: 0.16, monthlyGrowth: null },
})

test('shows the live count of a recently pinged server', () => {
  const [embed] = serverMessage(config, 'en', details(new Date().toISOString()), 12).embeds
  const values = embed.data.fields!.map(({ value }) => value)

  assert.equal(values[0], '**1,200** / 2,000')
  assert.ok(values.includes('`sky.example.com:25566`'))
  assert.ok(values.includes('+16 %'))
  assert.equal(embed.data.thumbnail?.url, 'https://cdn.test/images/servers/7.png')
})

test('marks a stale server as offline', () => {
  const [embed] = serverMessage(config, 'fr', details('2020-01-01T00:00:00Z'), 0).embeds

  assert.equal(embed.data.fields![0].value, t('fr', 'offline'))
})

test('builds every command and translation', () => {
  assert.deepEqual(
    commandData.map(({ name }) => name),
    ['server', 'top', 'vote', 'setup']
  )
  for (const language of LANGUAGES) assert.ok(t(language, 'error'))
})

test('keeps a hostile server name inside its ranking link', () => {
  const { server, growthStat } = details(new Date().toISOString())
  const row = { server: { ...server, name: 'a\\](https://evil.test)' }, growthStat, monthlyVoteCount: 0 }
  const [embed] = topMessage(config, 'en', 'players', [row]).embeds

  assert.ok(embed.data.description!.includes('[a\\\\\\]\\(https://evil.test\\)](https://site.test/servers/7)'))
})
