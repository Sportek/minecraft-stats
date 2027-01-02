import Server from '#models/server'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import redis from '@adonisjs/redis/services/main'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36'
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148'

const uid = () => randomUUID().replace(/-/g, '').slice(0, 10)

async function createUser(role: 'user' | 'admin' = 'user') {
  const user = await User.create({
    username: `sev_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    role,
    verified: true,
  })
  const accessToken = await User.accessTokens.create(user)
  return { user, token: accessToken.value!.release() }
}

async function createServer(overrides: Partial<Server> = {}) {
  return Server.create({
    name: `Server ${uid()}`,
    address: `${uid()}.example.com`,
    port: 25565,
    type: 'java',
    ...overrides,
  })
}

function send(client: ApiClient, server: Server, event: object, userAgent = BROWSER) {
  return client
    .post(`/api/v1/servers/${server.id}/events`)
    .header('user-agent', userAgent)
    .form(event)
}

function read(client: ApiClient, server: Server, token: string, days = 7) {
  return client.get(`/api/v1/servers/${server.id}/events`).qs({ days }).bearerToken(token)
}

test.group('Server events', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(async () => {
    await db.from('server_event_daily').delete()
    const keys = await redis.keys('mcstats:server:*')
    if (keys.length) await redis.del(...keys)
  })

  test('counts each type and source per day, once per visitor', async ({ client, assert }) => {
    const owner = await createUser()
    const server = await createServer({ userId: owner.user.id, ownerVerifiedAt: DateTime.now() })

    const first = await send(client, server, { type: 'copy', source: 'rankings' })
    first.assertStatus(204)
    await send(client, server, { type: 'copy', source: 'home' })
    await send(client, server, { type: 'copy', source: 'creator' }, PHONE)
    await send(client, server, { type: 'website' })

    const response = await read(client, server, owner.token)
    response.assertStatus(200)
    const body = response.body()
    assert.equal(body.trackedSince, DateTime.utc().toISODate())
    assert.deepEqual(body.totals, { copy: 2, website: 1 })
    assert.isNull(body.previous)
    assert.lengthOf(body.series, 7)
    assert.deepInclude(body.series[6], { copy: 2, website: 1 })
    assert.deepInclude(body.series[0], { copy: 0, website: 0 })
    assert.deepInclude(body.sources, { source: 'rankings', copy: 1, website: 0 })
    assert.deepInclude(body.sources, { source: 'creator', copy: 1, website: 0 })
    assert.deepInclude(body.sources, { source: 'other', copy: 0, website: 1 })
  })

  test('compares with the previous period once tracking covers it', async ({ client, assert }) => {
    const admin = await createUser('admin')
    const server = await createServer({ createdAt: DateTime.now().minus({ days: 100 }) })
    await db.table('server_event_daily').multiInsert(
      [0, 7, 20].map((daysAgo) => ({
        server_id: server.id,
        date: DateTime.utc().minus({ days: daysAgo }).toISODate(),
        type: 'copy',
        source: 'server',
        count: daysAgo + 1,
      }))
    )

    const week = await read(client, server, admin.token)
    assert.deepEqual(week.body().totals, { copy: 1, website: 0 })
    assert.deepEqual(week.body().previous, { copy: 8, website: 0 })

    const everything = await read(client, server, admin.token, 0)
    assert.lengthOf(everything.body().series, 21)
    assert.isNull(everything.body().previous)
  })

  test('ignores robots and servers that are not public', async ({ client, assert }) => {
    const server = await createServer()
    const hidden = await createServer({ hiddenAt: DateTime.now() })

    await send(client, server, { type: 'copy' }, 'Googlebot/2.1')
    const response = await send(client, hidden, { type: 'copy' })
    response.assertStatus(204)

    assert.lengthOf(await db.from('server_event_daily'), 0)
  })

  test('rejects an unknown type', async ({ client }) => {
    const server = await createServer()
    const response = await send(client, server, { type: 'hover' })
    response.assertStatus(422)
  })

  test('is readable by the verified owner and admins only', async ({ client }) => {
    const owner = await createUser()
    const other = await createUser()
    const admin = await createUser('admin')
    const server = await createServer({ userId: owner.user.id })

    const anonymous = await client.get(`/api/v1/servers/${server.id}/events`)
    anonymous.assertStatus(401)

    for (const token of [owner.token, other.token]) {
      const response = await read(client, server, token)
      response.assertStatus(403)
    }
    const response = await read(client, server, admin.token)
    response.assertStatus(200)
  })
})
