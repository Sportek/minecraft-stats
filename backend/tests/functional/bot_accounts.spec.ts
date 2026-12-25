import Server from '#models/server'
import User from '#models/user'
import UserProvider from '#models/user_provider'
import env from '#start/env'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

test.group('Bot accounts', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => {
    env.set('BOT_API_TOKEN', 'bot-secret')
    return () => env.set('BOT_API_TOKEN', undefined)
  })

  test('refuse un appel sans le jeton du bot', async ({ client }) => {
    const response = await client.get('/api/v1/bot/accounts/123')

    response.assertStatus(401)
  })

  test('renvoie le compte lié, avec ses serveurs', async ({ client }) => {
    const suffix = randomUUID().slice(0, 8)
    const discordId = `discord-${suffix}`
    const user = await User.create({
      email: `bot_${suffix}@example.com`,
      username: `bot_${suffix}`,
      password: 'password123',
    })
    await UserProvider.create({
      userId: user.id,
      provider: 'discord',
      providerUserId: discordId,
      confirmedAt: DateTime.now(),
    })
    const server = await Server.create({
      name: 'Owned',
      address: 'owned.test.example.com',
      port: 25565,
      type: 'java',
      userId: user.id,
    })

    const response = await client
      .get(`/api/v1/bot/accounts/${discordId}`)
      .header('authorization', 'Bearer bot-secret')

    response.assertStatus(200)
    response.assertBody({
      username: user.username,
      servers: [{ id: server.id, name: 'Owned', verified: false }],
      monthlyVotes: 0,
    })
  })
})
