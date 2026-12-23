import Server from '#models/server'
import ServerVoteReward from '#models/server_vote_reward'
import User from '#models/user'
import { sendVotifierVote } from '#services/reward_transport'
import VoteRewardService from '#services/vote_reward_service'
import { isPublicAddress, resolvePublicAddress } from '#utils/public_network'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { createHmac, randomUUID } from 'node:crypto'
import { createServer as createTcpServer, type AddressInfo } from 'node:net'

function uid() {
  return randomUUID().replace(/-/g, '').slice(0, 10)
}

async function createOwner() {
  const user = await User.create({
    username: `rwd_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    role: 'user',
    verified: true,
  })
  const token = await User.accessTokens.create(user)
  return { user, token: token.value!.release() }
}

async function createServer(userId: number, verified = true) {
  return Server.create({
    name: 'Rewarded server',
    address: `rwd-${uid()}.example.com`,
    port: 25565,
    type: 'java',
    userId,
    ownerVerifiedAt: verified ? DateTime.now() : null,
  })
}

const settings = {
  webhookUrl: 'https://hooks.example.com/vote',
  votifierHost: null,
  votifierPort: null,
}

async function fakeVotifier(reply: string) {
  const received: Buffer[] = []
  const server = createTcpServer((socket) => {
    socket.write('VOTIFIER 2 challenge123\n')
    socket.once('data', (data) => {
      received.push(data as Buffer)
      socket.end(`${reply}\r\n`)
    })
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const { port } = server.address() as AddressInfo
  return { port, received, close: () => server.close() }
}

test.group('Vote rewards — protection SSRF', () => {
  test('refuse les adresses internes', async ({ assert }) => {
    const blocked = [
      '127.0.0.1',
      '10.0.0.5',
      '172.18.0.2',
      '192.168.1.1',
      '169.254.169.254',
      '100.64.0.1',
      '0.0.0.0',
      '::1',
      'fd00::1',
      'fe80::1',
      '::ffff:127.0.0.1',
    ]
    for (const address of blocked) assert.isFalse(isPublicAddress(address), address)

    assert.isTrue(isPublicAddress('93.184.215.14'))
    assert.isNull(await resolvePublicAddress('localhost'))
  })
})

test.group('Vote rewards — Votifier v2', () => {
  test('envoie un vote signé avec le challenge', async ({ assert }) => {
    const votifier = await fakeVotifier('{"status":"ok"}')
    const result = await sendVotifierVote(
      { address: '127.0.0.1', port: votifier.port, token: 'token-secret' },
      { serviceName: 'MinecraftStats', username: 'Notch', address: '0.0.0.0', timestamp: 1 }
    )
    votifier.close()

    assert.equal(result, 'ok')
    const [packet] = votifier.received
    assert.equal(packet.readUInt16BE(0), 0x73_3a)
    assert.equal(packet.readUInt16BE(2), packet.length - 4)
    const { payload, signature } = JSON.parse(packet.subarray(4).toString())
    assert.equal(signature, createHmac('sha256', 'token-secret').update(payload).digest('base64'))
    assert.include(JSON.parse(payload), { username: 'Notch', challenge: 'challenge123' })
  })

  test('signale un jeton refusé', async ({ assert }) => {
    const votifier = await fakeVotifier('{"status":"error","cause":"CorruptedFrameException"}')
    const result = await sendVotifierVote(
      { address: '127.0.0.1', port: votifier.port, token: 'mauvais' },
      { serviceName: 'MinecraftStats', username: 'Notch', address: '0.0.0.0', timestamp: 1 }
    )
    votifier.close()

    assert.equal(result, 'rejected')
  })
})

test.group('Vote rewards — réglages et envoi', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => {
    const { resolve, post } = VoteRewardService
    return () => {
      Object.assign(VoteRewardService, { resolve, post })
    }
  })

  test('réservé au propriétaire vérifié', async ({ client }) => {
    const owner = await createOwner()
    const stranger = await createOwner()
    const unverified = await createServer(owner.user.id, false)
    const verified = await createServer(owner.user.id)

    const first = await client
      .get(`/api/v1/servers/${unverified.id}/vote-rewards`)
      .bearerToken(owner.token)
    first.assertStatus(403)

    const second = await client
      .put(`/api/v1/servers/${verified.id}/vote-rewards`)
      .bearerToken(stranger.token)
      .json(settings)
    second.assertStatus(403)
  })

  test('refuse un webhook non HTTPS et un hôte Votifier interne', async ({ client }) => {
    const owner = await createOwner()
    const server = await createServer(owner.user.id)

    const response = await client
      .put(`/api/v1/servers/${server.id}/vote-rewards`)
      .bearerToken(owner.token)
      .json({
        webhookUrl: 'http://hooks.example.com/vote',
        votifierHost: '127.0.0.1',
        votifierPort: 8192,
        votifierToken: 'token-secret',
      })
    response.assertStatus(422)
  })

  test('chiffre les secrets et ne les renvoie qu’à la génération', async ({ client, assert }) => {
    const owner = await createOwner()
    const server = await createServer(owner.user.id)
    const url = `/api/v1/servers/${server.id}/vote-rewards`
    const body = {
      ...settings,
      votifierHost: 'play.example.com',
      votifierPort: 8192,
      votifierToken: 'token-secret',
    }

    const created = await client.put(url).bearerToken(owner.token).json(body)
    created.assertStatus(200)
    const secret = created.body().webhookSecret
    assert.lengthOf(secret, 64)

    const row = await db.from('server_vote_rewards').where('server_id', server.id).first()
    assert.notInclude(row.webhook_secret, secret)
    assert.notInclude(row.votifier_token, 'token-secret')

    const shown = await client.get(url).bearerToken(owner.token)
    assert.notInclude(JSON.stringify(shown.body()), secret)
    assert.notInclude(JSON.stringify(shown.body()), 'token-secret')

    const updated = await client
      .put(url)
      .bearerToken(owner.token)
      .json({ ...body, votifierToken: undefined })
    assert.isNull(updated.body().webhookSecret)
  })

  test('envoie un webhook signé lors d’un vote', async ({ client, assert }) => {
    const owner = await createOwner()
    const server = await createServer(owner.user.id)
    const saved = await VoteRewardService.save(server, settings)
    const sent: { body: string; headers: Record<string, string> }[] = []
    VoteRewardService.resolve = async () => '93.184.215.14'
    VoteRewardService.post = async (_url, _address, body, headers) => {
      sent.push({ body, headers })
      return 204
    }

    const response = await client
      .post(`/api/v1/servers/${server.id}/vote`)
      .json({ username: `t_${uid()}`, visitorId: randomUUID(), acceptedTerms: true })
    response.assertStatus(200)
    await new Promise((done) => setTimeout(done, 200))

    assert.lengthOf(sent, 1)
    const [{ body, headers }] = sent
    assert.equal(
      headers['X-MinecraftStats-Signature'],
      VoteRewardService.signature(saved.newSecret!, headers['X-MinecraftStats-Timestamp'], body)
    )
  })

  test('ignore les réglages d’un ancien propriétaire', async ({ assert }) => {
    const previous = await createOwner()
    const next = await createOwner()
    const server = await createServer(previous.user.id)
    await VoteRewardService.save(server, settings)

    server.userId = next.user.id
    await server.save()

    assert.isNull(await VoteRewardService.find(server))
    assert.isNotNull(await ServerVoteReward.findBy('serverId', server.id))
  })
})
