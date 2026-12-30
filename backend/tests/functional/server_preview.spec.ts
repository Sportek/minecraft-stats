import User from '#models/user'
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

  const { pingServer, resolvesPublicly } = ServerRegistrationService
  group.each.setup(() => {
    ServerRegistrationService.resolvesPublicly = async () => true
  })
  group.each.teardown(() => {
    Object.assign(ServerRegistrationService, { pingServer, resolvesPublicly })
  })

  test('describes a server that can be added', async ({ assert }) => {
    stubPing(`Preview ${uid()}`)

    const result = await preview(`play.preview-${uid()}.com`)

    assert.containsSubset(result, { status: 'found', players: 12, maxPlayers: 100 })
  })

  test('never pings an address resolving to a private network', async ({ assert }) => {
    ServerRegistrationService.resolvesPublicly = resolvesPublicly
    ServerRegistrationService.pingServer = async () => assert.fail('pinged a private address')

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

  test('requires a session', async ({ client }) => {
    const response = await client
      .post('/api/v1/servers/preview')
      .json({ address: 'mc.example.com', port: 25565, type: 'java' })

    response.assertStatus(401)
  })
})
