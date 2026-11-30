import ResetPasswordNotification from '#mails/reset_password_notification'
import VerifyENotification from '#mails/verify_e_notification'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import mail from '@adonisjs/mail/services/main'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'

function uid() {
  return randomUUID().replace(/-/g, '').slice(0, 10)
}

async function createUser(fields: Partial<User> = {}) {
  return User.create({
    username: `locale_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    verified: true,
    ...fields,
  })
}

async function tokenFor(user: User) {
  const token = await User.accessTokens.create(user)
  return token.value!.release()
}

test.group('Langue du compte — réglage', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('exige une authentification (401)', async ({ client }) => {
    const response = await client.patch('/api/v1/account/locale').json({ locale: 'fr' })
    response.assertStatus(401)
  })

  test('refuse une langue que le site ne propose pas (422)', async ({ client }) => {
    const user = await createUser()

    const response = await client
      .patch('/api/v1/account/locale')
      .bearerToken(await tokenFor(user))
      .json({ locale: 'de' })

    response.assertStatus(422)
  })

  test('enregistre la langue et la renvoie dans /me', async ({ client, assert }) => {
    const user = await createUser()
    const token = await tokenFor(user)

    const response = await client
      .patch('/api/v1/account/locale')
      .bearerToken(token)
      .json({ locale: 'es' })
    response.assertStatus(200)
    assert.equal(response.body().user.locale, 'es')
    assert.equal(response.body().user.email, user.email)

    await user.refresh()
    assert.equal(user.locale, 'es')

    const me = await client.get('/api/v1/me').bearerToken(token)
    assert.equal(me.body().user.locale, 'es')
  })
})

test.group('Langue du compte — inscription', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.teardown(() => mail.restore())

  async function register(client: ApiClient, language: string) {
    const email = `${uid()}@example.com`
    const response = await client
      .post('/api/v1/register')
      .header('Accept-Language', language)
      .json({ username: `new_${uid()}`, email, password: 'password123' })
    response.assertStatus(200)
    return User.findByOrFail('email', email)
  }

  test('retient la langue du site, espagnol compris', async ({ client, assert }) => {
    const { mails } = mail.fake()

    const user = await register(client, 'es-ES')

    assert.equal(user.locale, 'es')
    // Pas de traduction espagnole des e-mails : celui de vérification part en anglais.
    mails.assertQueued(
      VerifyENotification,
      (message) => message.subject === 'Verify your email address'
    )
  })

  test("laisse la langue vide quand celle du site n'est pas proposée", async ({
    client,
    assert,
  }) => {
    mail.fake()

    const user = await register(client, 'de')

    assert.isNull(user.locale)
  })
})

test.group('Langue du compte — e-mails', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.teardown(() => mail.restore())

  test('le mail de réinitialisation suit la langue du compte, pas celle de la requête', async ({
    client,
  }) => {
    const { mails } = mail.fake()
    const user = await createUser({ locale: 'fr' })

    const response = await client
      .post('/api/v1/forgot-password')
      .header('Accept-Language', 'en')
      .json({ email: user.email })
    response.assertStatus(200)

    mails.assertQueued(
      ResetPasswordNotification,
      (message) => message.locale === 'fr' && message.subject !== 'Reset your password'
    )
  })

  test('sans langue choisie, le mail de réinitialisation suit la requête', async ({ client }) => {
    const { mails } = mail.fake()
    const user = await createUser()

    await client
      .post('/api/v1/forgot-password')
      .header('Accept-Language', 'en')
      .json({ email: user.email })

    mails.assertQueued(ResetPasswordNotification, (message) => message.locale === 'en')
  })
})
