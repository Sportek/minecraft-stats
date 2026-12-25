import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'

function uid() {
  return randomUUID().replace(/-/g, '').slice(0, 10)
}

async function createOAuthUser(fields: Partial<User> = {}) {
  return User.create({
    username: `oauth_${uid()}`,
    email: `${uid()}@example.com`,
    password: null,
    provider: 'google',
    verified: true,
    ...fields,
  })
}

async function tokenFor(user: User, name?: string) {
  const token = await User.accessTokens.create(user, ['*'], { name })
  return token.value!.release()
}

test.group('Set password', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('requires authentication', async ({ client }) => {
    const response = await client.post('/api/v1/set-password').json({ password: 'password123' })
    response.assertStatus(401)
  })

  test('rejects a login on an account without a password', async ({ client }) => {
    const user = await createOAuthUser()

    const response = await client
      .post('/api/v1/login')
      .json({ email: user.email, password: 'password123' })

    response.assertStatus(400)
  })

  test('sets a first password, which then works to log in', async ({ client, assert }) => {
    const user = await createOAuthUser()
    const token = await tokenFor(user)
    const otherSession = await tokenFor(user)

    const before = await client.get('/api/v1/me').bearerToken(token)
    assert.isFalse(before.body().user.hasPassword)

    const response = await client
      .post('/api/v1/set-password')
      .bearerToken(token)
      .json({ password: 'brand-new-password' })
    response.assertStatus(200)
    assert.isTrue(response.body().user.hasPassword)

    const revoked = await client.get('/api/v1/me').bearerToken(otherSession)
    revoked.assertStatus(401)

    const login = await client
      .post('/api/v1/login')
      .json({ email: user.email, password: 'brand-new-password' })
    login.assertStatus(200)
  })

  test('refuses an account that already has a password', async ({ client, assert }) => {
    const user = await createOAuthUser({ password: 'password123' })

    const response = await client
      .post('/api/v1/set-password')
      .bearerToken(await tokenFor(user))
      .json({ password: 'brand-new-password' })

    response.assertStatus(400)
    await user.refresh()
    assert.isTrue(user.hasPassword)
  })

  test('refuses an unverified account', async ({ client }) => {
    const user = await createOAuthUser({ verified: false })

    const response = await client
      .post('/api/v1/set-password')
      .bearerToken(await tokenFor(user))
      .json({ password: 'brand-new-password' })

    response.assertStatus(400)
  })

  test('refuses a named API token', async ({ client }) => {
    const user = await createOAuthUser()

    const response = await client
      .post('/api/v1/set-password')
      .bearerToken(await tokenFor(user, 'bot'))
      .json({ password: 'brand-new-password' })

    response.assertStatus(403)
  })
})
