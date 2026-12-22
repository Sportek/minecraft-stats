import Server from '#models/server'
import ServerVote from '#models/server_vote'
import User from '#models/user'
import AnalyticsService from '#services/analytics_service'
import VoteService from '#services/vote_service'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

function uid() {
  return randomUUID().replace(/-/g, '').slice(0, 10)
}

async function tokenFor(role: 'user' | 'admin') {
  const user = await User.create({
    username: `votes_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    role,
    verified: true,
  })
  const token = await User.accessTokens.create(user)
  return token.value!.release()
}

async function createServer(voteCount = 0) {
  return Server.create({
    name: 'Moderated Votes',
    address: `votes-${uid()}.example.com`,
    port: 25565,
    type: 'java',
    voteCount,
  })
}

async function createVotes(serverId: number, ip: string, count: number) {
  return ServerVote.createMany(
    Array.from({ length: count }, () => ({
      serverId,
      username: `t_${uid()}`,
      ipHash: AnalyticsService.hashNetwork(ip),
    }))
  )
}

function vote(serverId: number) {
  return {
    url: `/api/v1/servers/${serverId}/vote`,
    payload: { username: `t_${uid()}`, visitorId: randomUUID(), acceptedTerms: true },
  }
}

test.group('Vote limits', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('deux adresses IPv6 du même /64 partagent le cooldown', async ({ client }) => {
    const server = await createServer()

    const first = vote(server.id)
    const accepted = await client
      .post(first.url)
      .header('CF-Connecting-IP', '2001:db8:1:2::1')
      .json(first.payload)
    accepted.assertStatus(200)

    const second = vote(server.id)
    const sameNetwork = await client
      .post(second.url)
      .header('CF-Connecting-IP', '2001:db8:1:2:ffff:ffff:ffff:ffff')
      .json(second.payload)
    sameNetwork.assertStatus(429)

    const third = vote(server.id)
    const otherNetwork = await client
      .post(third.url)
      .header('CF-Connecting-IP', '2001:db8:1:3::1')
      .json(third.payload)
    otherNetwork.assertStatus(200)
  })

  test('plafonne les votes d’un réseau sur 24 h', async ({ client, assert }) => {
    const server = await createServer()
    const votes = await createVotes(server.id, '198.51.100.20', VoteService.DAILY_NETWORK_LIMIT)
    const earlier = DateTime.now().minus({ hours: 3 })
    await ServerVote.query()
      .whereIn(
        'id',
        votes.map((v) => v.id)
      )
      .update({ created_at: earlier.toSQL() })

    const attempt = vote(server.id)
    const response = await client
      .post(attempt.url)
      .header('CF-Connecting-IP', '198.51.100.20')
      .json(attempt.payload)

    response.assertStatus(429)
    const nextVoteAt = DateTime.fromISO(response.body().nextVoteAt)
    assert.closeTo(nextVoteAt.diff(earlier, 'hours').hours, 24, 0.1)
  })
})

test.group('Vote moderation', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('réservé aux admins', async ({ client }) => {
    const anonymous = await client.get('/api/v1/admin/votes')
    anonymous.assertStatus(401)

    const user = await client.get('/api/v1/admin/votes').bearerToken(await tokenFor('user'))
    user.assertStatus(403)
  })

  test('signale un pic et liste les votes du jour', async ({ client, assert }) => {
    const server = await createServer()
    await createVotes(server.id, '198.51.100.30', 12)
    const token = await tokenFor('admin')
    const day = DateTime.utc().toISODate()

    const days = await client.get('/api/v1/admin/votes').bearerToken(token)
    days.assertStatus(200)
    const entry = days.body().find((d: { serverId: number }) => d.serverId === server.id)
    assert.include(entry, { day, votes: 12, networks: 1, topNetworkVotes: 12, isSpike: true })

    const votes = await client.get(`/api/v1/admin/votes/${server.id}/${day}`).bearerToken(token)
    votes.assertStatus(200)
    assert.lengthOf(votes.body(), 12)
  })

  test('invalide puis rétablit les votes d’un réseau', async ({ client, assert }) => {
    const server = await createServer(5)
    await createVotes(server.id, '198.51.100.40', 3)
    await createVotes(server.id, '198.51.100.41', 2)
    const token = await tokenFor('admin')
    const selection = {
      serverId: server.id,
      day: DateTime.utc().toISODate(),
      network: AnalyticsService.hashNetwork('198.51.100.40'),
    }
    const moderate = (invalidated: boolean) =>
      client
        .patch('/api/v1/admin/votes')
        .bearerToken(token)
        .json({ ...selection, invalidated })

    const invalidation = await moderate(true)
    invalidation.assertBodyContains({ changed: 3 })
    await server.refresh()
    assert.equal(server.voteCount, 2)
    assert.equal(await VoteService.monthlyCount(server.id), 2)

    const ranking = await client.get('/api/v1/servers/paginate').qs({
      sort: 'votes',
      search: server.address,
    })
    assert.equal(ranking.body().data[0].monthlyVoteCount, 2)

    const repeated = await moderate(true)
    repeated.assertBodyContains({ changed: 0 })

    const restored = await moderate(false)
    restored.assertBodyContains({ changed: 3 })
    await server.refresh()
    assert.equal(server.voteCount, 5)
  })
})
