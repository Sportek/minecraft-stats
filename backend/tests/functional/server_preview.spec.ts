import User from '#models/user'
import { resolvesToPublicIp } from '#validators/helpers'
import ServerRegistrationService from '#services/server_registration_service'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'

const uid = () => randomUUID().replace(/-/g, '').slice(0, 10)

const stubPing = (motd: string) => {
  ServerRegistrationService.pingServer = async () => ({
    players: { online: 12, max: 100 },
    version: { name: '1.21' },
    description: motd,
    favicon: `data:image/png;base64,${Buffer.from(motd).toString('base64')}`,
  })
}

const preview = (address: string) =>
  ServerRegistrationService.preview({ address, port: 25565, type: 'java' })

test.group('Server preview', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  const { pingServer } = ServerRegistrationService
  group.each.teardown(() => {
    ServerRegistrationService.pingServer = pingServer
  })

  test('describes a server that can be added', async ({ assert }) => {
    stubPing(`Preview ${uid()}`)

    const result = await preview(`play.preview-${uid()}.com`)

    assert.containsSubset(result, { status: 'found', players: 12, maxPlayers: 100 })
  })

  test('reports an address resolving to a private network as unreachable', async ({ assert }) => {
    assert.deepEqual(await preview('localhost'), { status: 'unreachable' })
  })

  test('does not name a tracked server awaiting approval', async ({ assert }) => {
    const motd = `Preview ${uid()}`
    const address = `play.preview-${uid()}.com`
    stubPing(motd)
    const owner = await User.create({
      username: `pre_${uid()}`,
      email: `${uid()}@example.com`,
      password: 'password123',
      role: 'user',
      verified: true,
    })
    await ServerRegistrationService.register(
      { name: 'Pending', address, port: 25565, type: 'java', categories: [], languages: [] },
      owner
    )

    assert.deepEqual(await preview(address), { status: 'tracked', server: null })
  })

  test('treats private addresses written any way as private', async ({ assert }) => {
    for (const host of ['::ffff:7f00:1', '::ffff:a9fe:a9fe', '0:0:0:0:0:0:0:1', '10.0.0.5']) {
      assert.isFalse(await resolvesToPublicIp(host, false), host)
    }
    assert.isTrue(await resolvesToPublicIp('1.1.1.1', false))
  })

  test('requires a session', async ({ client }) => {
    const response = await client
      .post('/api/v1/servers/preview')
      .json({ address: 'mc.example.com', port: 25565, type: 'java' })

    response.assertStatus(401)
  })
})
