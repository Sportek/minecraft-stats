import Category from '#models/category'
import LinkPage from '#models/link_page'
import Server from '#models/server'
import CacheService from '#services/cache_service'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

const uid = () => randomUUID().replace(/-/g, '').slice(0, 10)

async function createPage({ views = 0, daysAgo = 0, listed = true } = {}) {
  const user = await User.create({
    username: `wst_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    verified: true,
  })
  const page = await LinkPage.create({
    userId: user.id,
    displayName: 'NovaBuilds',
    locale: 'en',
    listedInDirectory: listed,
    publishedAt: DateTime.now(),
    featuredAt: DateTime.now(),
  })
  const handle = `w${uid()}`
  await page.related('handles').create({ handle, isCurrent: true })
  if (views) {
    await db.table('link_page_daily').insert({
      link_page_id: page.id,
      date: DateTime.utc().minus({ days: daysAgo }).toISODate(),
      dimension: 'source',
      value: 'direct',
      views,
    })
  }
  return handle
}

test.group('Website stats', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(async () => {
    await CacheService.invalidate('website-stats')
  })

  test('totals the votes and the categories of listed servers', async ({ client, assert }) => {
    const before = await client.get('/api/v1/website-stats')
    await CacheService.invalidate('website-stats')
    const category = await Category.create({ name: `Cat ${uid()}` })
    const server = await Server.create({
      name: `Votes ${uid()}`,
      address: `${uid()}.example.com`,
      port: 25565,
      voteCount: 7,
      moderationStatus: 'approved',
    })
    await server.related('categories').attach([category.id])

    const after = await client.get('/api/v1/website-stats')

    assert.equal(after.body().totalVotes - before.body().totalVotes, 7)
    assert.equal(after.body().categoryCounts[category.id], 1)
  })

  test('names the listed page viewed the most this week', async ({ client, assert }) => {
    await createPage({ views: 5 })
    const top = await createPage({ views: 9, daysAgo: 6 })
    await createPage({ views: 50, daysAgo: 7 })
    await createPage({ views: 80, listed: false })

    const response = await client.get('/api/v1/website-stats')

    response.assertStatus(200)
    assert.equal(response.body().topCreator.handle, top)
  })
})
