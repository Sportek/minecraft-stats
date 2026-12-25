import User from '#models/user'
import UserProvider from '#models/user_provider'
import { AllyManager } from '@adonisjs/ally'
import testUtils from '@adonisjs/core/services/test_utils'
import mail from '@adonisjs/mail/services/main'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

async function createUser() {
  const suffix = randomUUID().replace(/-/g, '').slice(0, 8)
  return User.create({
    email: `oauth_${suffix}@example.com`,
    username: `oauth_${suffix}`,
    password: 'password123',
    verified: true,
  })
}

async function bearerFor(user: User) {
  const token = await User.accessTokens.create(user)
  return token.value!.release()
}

function createLink(user: User, providerUserId: string | null) {
  return UserProvider.create({
    userId: user.id,
    provider: 'discord',
    providerUserId,
    confirmedAt: DateTime.now(),
  })
}

function fakeDiscord(account: { id: string; email: string; verified?: boolean }) {
  const original = AllyManager.prototype.use
  AllyManager.prototype.use = () =>
    ({
      accessDenied: () => false,
      stateMisMatch: () => false,
      hasError: () => false,
      user: async () => ({
        id: account.id,
        email: account.email,
        nickName: `discord_${account.id}`,
        name: `discord_${account.id}`,
        avatarUrl: null,
        emailVerificationState: account.verified === false ? 'unverified' : 'verified',
      }),
    }) as any
  return () => {
    AllyManager.prototype.use = original
  }
}

const discordLinks = (user: User) =>
  UserProvider.query().where('user_id', user.id).where('provider', 'discord')

test.group('OAuth callback', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => {
    mail.fake()
    return () => mail.restore()
  })

  test('lie au compte connecté un Discord dont l’email diffère', async ({
    client,
    assert,
    cleanup,
  }) => {
    const user = await createUser()
    const id = randomUUID()
    cleanup(fakeDiscord({ id, email: `other_${id}@example.com` }))

    const response = await client.get('/api/v1/callback/discord').bearerToken(await bearerFor(user))

    response.assertStatus(200)
    response.assertBody({ status: 'linked' })
    const [link] = await discordLinks(user)
    assert.equal(link.providerUserId, id)
    assert.isNotNull(link.confirmedAt)
    assert.isNull(await User.findBy('email', `other_${id}@example.com`))
  })

  test('connecte ensuite le compte lié malgré l’email différent', async ({
    client,
    assert,
    cleanup,
  }) => {
    const user = await createUser()
    const id = randomUUID()
    await createLink(user, id)
    cleanup(fakeDiscord({ id, email: `other_${id}@example.com` }))

    const response = await client.get('/api/v1/callback/discord')

    response.assertStatus(200)
    assert.equal(response.body().user.id, user.id)
  })

  test('refuse un Discord déjà lié à un autre compte', async ({ client, assert, cleanup }) => {
    const owner = await createUser()
    const user = await createUser()
    const id = randomUUID()
    await createLink(owner, id)
    cleanup(fakeDiscord({ id, email: owner.email }))

    const response = await client.get('/api/v1/callback/discord').bearerToken(await bearerFor(user))

    response.assertStatus(409)
    assert.lengthOf(await discordLinks(user), 0)
  })

  test('refuse de remplacer le Discord déjà lié au compte', async ({ client, assert, cleanup }) => {
    const user = await createUser()
    await createLink(user, 'first')
    cleanup(fakeDiscord({ id: randomUUID(), email: user.email }))

    const response = await client.get('/api/v1/callback/discord').bearerToken(await bearerFor(user))

    response.assertStatus(409)
    const [link] = await discordLinks(user)
    assert.equal(link.providerUserId, 'first')
  })

  test('refuse un autre Discord à l’email non vérifié sur un compte déjà lié', async ({
    client,
    cleanup,
  }) => {
    const user = await createUser()
    await createLink(user, 'first')
    cleanup(fakeDiscord({ id: randomUUID(), email: user.email, verified: false }))

    const response = await client.get('/api/v1/callback/discord')

    response.assertStatus(409)
  })

  test('complète l’identifiant d’un ancien lien à la connexion', async ({
    client,
    assert,
    cleanup,
  }) => {
    const user = await createUser()
    await createLink(user, null)
    const id = randomUUID()
    cleanup(fakeDiscord({ id, email: user.email }))

    const response = await client.get('/api/v1/callback/discord')

    response.assertStatus(200)
    const [link] = await discordLinks(user)
    assert.equal(link.providerUserId, id)
  })

  test('sans session, un email connu demande toujours une confirmation', async ({
    client,
    cleanup,
  }) => {
    const user = await createUser()
    cleanup(fakeDiscord({ id: randomUUID(), email: user.email }))

    const response = await client.get('/api/v1/callback/discord')

    response.assertStatus(202)
  })
})
