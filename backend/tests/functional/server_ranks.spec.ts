import Server from '#models/server'
import ServerVote from '#models/server_vote'
import CacheService from '#services/cache_service'
import testUtils from '@adonisjs/core/services/test_utils'
import redis from '@adonisjs/redis/services/main'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

// Far above anything a seeded database holds, so the ranks do not depend on it.
const HUGE = 2_000_000_000

async function createServer(name: string, players: number, votes: number) {
  const server = await Server.create({
    name,
    address: `${name}.ranks.example.com`,
    port: 25565,
    type: 'java',
    lastPlayerCount: players,
    lastStatsAt: DateTime.now(),
    peakPlayerCount: players,
  })
  await ServerVote.createMany(
    Array.from({ length: votes }, (_, index) => ({ serverId: server.id, username: `v${index}` }))
  )
  await redis.del(CacheService.ranksKey(server.id))
  return server
}

test.group('Server ranks', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('ranks a server and says what it takes to pass the one above', async ({ client }) => {
    await createServer('first', HUGE, 40)
    const second = await createServer('second', HUGE - 1, 38)

    const response = await client.get(`/api/v1/servers/${second.id}/ranks`)

    response.assertStatus(200)
    response.assertBody({
      players: 2,
      peak: 2,
      votes: { count: 38, rank: 2, next: { name: 'first', votesToPass: 3 } },
    })
  })

  test('gives no record or vote rank without a record or a vote', async ({ client, assert }) => {
    const server = await createServer('quiet', 1, 0)
    await server.merge({ peakPlayerCount: null }).save()

    const response = await client.get(`/api/v1/servers/${server.id}/ranks`)

    assert.isNull(response.body().peak)
    assert.isNull(response.body().votes.rank)
  })

  test('answers 404 for a hidden server', async ({ client }) => {
    const server = await createServer('hidden', 10, 0)
    await server.merge({ hiddenAt: DateTime.now() }).save()

    const response = await client.get(`/api/v1/servers/${server.id}/ranks`)

    response.assertStatus(404)
  })
})
