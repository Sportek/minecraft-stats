import assert from 'node:assert/strict'
import { test } from 'node:test'
import { commandData } from '../src/controllers/index.js'
import { LANGUAGES, t } from '../src/i18n/index.js'
import type { ServerOverview } from '../src/models/server.js'
import { loadBanners } from '../src/views/banners.js'
import { rankingView } from '../src/views/ranking_view.js'
import { serverView } from '../src/views/server_view.js'

const links = { websiteUrl: 'https://site.test', assetsUrl: 'https://cdn.test' }

const overview = (lastStatsAt: string, monthlyVotes = 12): ServerOverview => ({
  monthlyVotes,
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

const rendered = (message: { components: { toJSON(): unknown }[] }) =>
  JSON.stringify(message.components.map((component) => component.toJSON()))

test('shows the live count of a recently pinged server', () => {
  const card = rendered(serverView(links, 'en', overview(new Date().toISOString())))

  assert.ok(card.includes('**1,200 / 2,000**'))
  assert.match(card, /```\\nsky\.example\.com:25566\\n```/)
  assert.ok(card.includes('+16 %'))
  assert.ok(card.includes('https://cdn.test/images/servers/7.png'))
})

test('marks a stale server as offline', () => {
  const card = rendered(serverView(links, 'fr', overview('2020-01-01T00:00:00Z', 0)))

  assert.ok(card.includes(t('fr', 'offline')))
  assert.ok(!card.includes('1 200'))
})

test('links a banner only once the site serves it', async () => {
  const before = rendered(rankingView(links, 'en', 'players', []))
  await loadBanners(links.websiteUrl, async () =>
    new Response(null, { headers: { 'content-type': 'image/png' } })
  )
  const after = rendered(rankingView(links, 'en', 'players', []))

  assert.ok(!before.includes('/discord/rankings.png'))
  assert.ok(after.includes('https://site.test/discord/rankings.png'))
})

test('builds every command and translation', () => {
  assert.deepEqual(
    commandData.map(({ name }) => name),
    ['server', 'top', 'vote', 'voters', 'remind', 'compare', 'graph', 'search', 'account', 'setup']
  )
  for (const language of LANGUAGES) assert.ok(t(language, 'error'))
})

test('keeps a hostile server name inside its ranking link', () => {
  const { server, growthStat } = overview(new Date().toISOString())
  const row = { server: { ...server, name: 'a\\](https://evil.test)' }, growthStat, monthlyVoteCount: 0 }
  const card = rendered(rankingView(links, 'en', 'players', [row]))

  assert.ok(card.includes(JSON.stringify('[a\\\\\\]\\(https://evil.test\\)](https://site.test/servers/7)').slice(1, -1)))
})
