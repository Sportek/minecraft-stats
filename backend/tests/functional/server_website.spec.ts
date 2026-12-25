import User from '#models/user'
import ServerRegistrationService from '#services/server_registration_service'
import { UpdateServerValidator } from '#validators/server'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'

function uid() {
  return randomUUID().replace(/-/g, '').slice(0, 10)
}

async function createOwner() {
  return User.create({
    username: `web_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    role: 'user',
    verified: true,
  })
}

async function register(website?: string) {
  const motd = `Website ${uid()}`
  ServerRegistrationService.pingServer = async () => ({
    players: { online: 0, max: 100 },
    version: { name: '1.21' },
    description: motd,
    favicon: `data:image/png;base64,${Buffer.from(motd).toString('base64')}`,
  })

  const result = await ServerRegistrationService.register(
    {
      name: 'Website',
      address: `play.web-${uid()}.com`,
      port: 25565,
      type: 'java',
      website,
      categories: [],
      languages: [],
    },
    await createOwner()
  )
  if (result.status !== 'created') throw new Error('expected creation')
  await result.server.refresh()
  return result.server
}

test.group('Server website', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  const realPing = ServerRegistrationService.pingServer
  group.each.teardown(() => {
    ServerRegistrationService.pingServer = realPing
  })

  test('is not inferred from the address on registration', async ({ assert }) => {
    const server = await register()

    assert.isNull(server.website)
    assert.isNotNull(server.hostDomain)
  })

  test('stores the website typed by the owner', async ({ assert }) => {
    const server = await register('https://example.com/')

    assert.equal(server.website, 'example.com')
  })

  test('can be cleared by an update', async ({ assert }) => {
    const data = await UpdateServerValidator.validate({ website: null })

    assert.propertyVal(data, 'website', null)
  })
})
