import LinkBlock from '#models/link_block'
import LinkPlatform from '#models/link_platform'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import redis from '@adonisjs/redis/services/main'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'

const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36'
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148'

const uid = () => randomUUID().replace(/-/g, '').slice(0, 10)

async function createPage(client: ApiClient) {
  const user = await User.create({
    username: `lst_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    role: 'user',
    verified: true,
  })
  const accessToken = await User.accessTokens.create(user)
  const token = accessToken.value!.release()
  const handle = `s${uid()}`
  const created = await client
    .post('/api/v1/account/link-page')
    .bearerToken(token)
    .json({ handle, displayName: 'NovaBuilds' })
  created.assertStatus(201)

  const youtube = await LinkPlatform.findByOrFail('name', 'YouTube')
  const saved = await client
    .put('/api/v1/account/link-page/blocks')
    .bearerToken(token)
    .json({
      blocks: [
        {
          type: 'link',
          title: 'My channel',
          items: [{ platformId: youtube.id, url: 'https://youtube.com/@nova' }],
        },
      ],
    })
  saved.assertStatus(200)
  const block = saved.body().blocks[0]
  return { token, handle, blockId: block.id as number, itemId: block.items[0].id as number }
}

function send(client: ApiClient, handle: string, event: object, userAgent = BROWSER) {
  return client
    .post(`/api/v1/link-pages/${handle}/events`)
    .header('user-agent', userAgent)
    .header('CF-IPCountry', 'CA')
    .form(event)
}

async function stats(client: ApiClient, token: string, days = 30) {
  const response = await client
    .get('/api/v1/account/link-page/stats')
    .qs({ days })
    .bearerToken(token)
  response.assertStatus(200)
  return response.body()
}

test.group('Link page statistics', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(async () => {
    const keys = await redis.keys('mcstats:link:*')
    if (keys.length) await redis.del(...keys)
  })

  test('counts a view and a click under their source', async ({ client, assert }) => {
    const { token, handle, blockId, itemId } = await createPage(client)

    const view = await send(client, handle, { type: 'view', src: 'YouTube' })
    view.assertStatus(204)
    await send(client, handle, { type: 'click', src: 'youtube', blockId, itemId })

    const summary = await stats(client, token, 7)
    assert.deepEqual(summary.totals, { views: 1, clicks: 1 })
    assert.deepEqual(summary.previous, { views: 0, clicks: 0 })
    assert.lengthOf(summary.series, 7)
    assert.deepEqual(summary.sources, [{ value: 'youtube', views: 1, clicks: 1 }])
    assert.deepEqual(summary.countries, [{ value: 'CA', views: 1, clicks: 1 }])
    assert.deepEqual(summary.devices, [{ value: 'desktop', views: 1, clicks: 1 }])
    assert.deepEqual(summary.links, [
      { blockId, itemId, label: 'My channel', context: null, clicks: 1 },
    ])
  })

  test('counts the same visitor once per button', async ({ client, assert }) => {
    const { token, handle, blockId, itemId } = await createPage(client)

    for (let attempt = 0; attempt < 3; attempt++) {
      await send(client, handle, { type: 'view' })
      await send(client, handle, { type: 'click', blockId, itemId })
    }
    await send(client, handle, { type: 'view' }, PHONE)

    const summary = await stats(client, token)
    assert.deepEqual(summary.totals, { views: 2, clicks: 1 })
  })

  test('counts a new view when the visitor comes back through another source', async ({
    client,
    assert,
  }) => {
    const { token, handle } = await createPage(client)

    await send(client, handle, { type: 'view' })
    await send(client, handle, { type: 'view', src: 'yt' })
    await send(client, handle, { type: 'view', src: 'yt' })

    const summary = await stats(client, token)
    assert.equal(summary.totals.views, 2)
  })

  test('ignores robots and buttons that are not on the page', async ({ client, assert }) => {
    const { token, handle, blockId } = await createPage(client)
    const other = await createPage(client)

    await send(client, handle, { type: 'view' }, 'Googlebot/2.1')
    await send(client, handle, { type: 'click', blockId })
    await send(client, handle, { type: 'click', blockId: other.blockId, itemId: other.itemId })

    const summary = await stats(client, token)
    assert.deepEqual(summary.totals, { views: 0, clicks: 0 })
  })

  test('keeps the history of a removed block', async ({ client, assert }) => {
    const { token, handle, blockId, itemId } = await createPage(client)
    await send(client, handle, { type: 'click', blockId, itemId })

    await client.put('/api/v1/account/link-page/blocks').bearerToken(token).json({ blocks: [] })

    const removed = await LinkBlock.findOrFail(blockId)
    assert.isNotNull(removed.archivedAt)
    const summary = await stats(client, token)
    assert.equal(summary.links[0].clicks, 1)
  })

  test('groups the sources past fifty a day under other', async ({ client, assert }) => {
    const { token, handle } = await createPage(client)
    for (let index = 0; index < 50; index++) {
      await send(client, handle, { type: 'view', src: `s${index}` }, `${BROWSER} ${index}`)
    }

    await send(client, handle, { type: 'view', src: 'one-too-many' }, PHONE)

    const { sources } = await stats(client, token)
    assert.lengthOf(sources, 51)
    assert.include(
      sources.map((source: { value: string }) => source.value),
      'other'
    )
  })

  test('stores no address', async ({ client, assert }) => {
    const { handle } = await createPage(client)
    await send(client, handle, { type: 'view' })

    const rows = await db.from('link_page_daily').select('value')

    assert.notInclude(JSON.stringify(rows), '127.0.0.1')
  })
})
