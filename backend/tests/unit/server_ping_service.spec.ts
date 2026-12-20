import Server from '#models/server'
import ServerPingService from '#services/server_ping_service'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

function minutesFromNow(date: DateTime | null) {
  return Math.round(date!.diff(DateTime.now(), 'minutes').minutes)
}

function serverWith(attributes: Partial<Server> = {}) {
  const server = new Server()
  server.id = 1
  server.address = '192.0.2.1'
  server.port = 25565
  server.merge({ hasCustomImage: true, ...attributes })
  return server
}

test.group('ServerPingService.computeNextPingAt', () => {
  test('un serveur très fréquenté est repingué toutes les 5 minutes', ({ assert }) => {
    const server = serverWith({ lastPlayerCount: 500 })
    assert.equal(minutesFromNow(ServerPingService.computeNextPingAt(server, true)), 5)
  })

  test('un serveur ordinaire est repingué toutes les 10 minutes', ({ assert }) => {
    const server = serverWith({ lastPlayerCount: 10 })
    assert.equal(minutesFromNow(ServerPingService.computeNextPingAt(server, true)), 10)
  })

  test('un serveur jamais joignable passe en cadence froide', ({ assert }) => {
    const server = serverWith({ lastStatsAt: null })
    assert.equal(minutesFromNow(ServerPingService.computeNextPingAt(server, false)), 30)
  })

  test('un serveur injoignable depuis plus de 6 h passe en cadence morte', ({ assert }) => {
    const server = serverWith({ lastStatsAt: DateTime.now().minus({ hours: 7 }) })
    assert.equal(minutesFromNow(ServerPingService.computeNextPingAt(server, false)), 360)
  })
})

test.group('ServerPingService.applyPing', () => {
  const ping = {
    players: { online: 42, max: 100 },
    version: { name: '1.21' },
    description: 'Un serveur de test',
  }

  test('un ping réussi met à jour les compteurs, le pic et la version', async ({ assert }) => {
    const server = serverWith({ peakPlayerCount: 10 })
    const createdAt = new Date()

    const row = await ServerPingService.applyPing(server, ping, createdAt)

    assert.deepEqual(row, { server_id: 1, player_count: 42, max_count: 100, created_at: createdAt })
    assert.equal(server.lastPlayerCount, 42)
    assert.equal(server.lastMaxCount, 100)
    assert.equal(server.peakPlayerCount, 42)
    assert.equal(server.version, '1.21')
    assert.exists(server.lastOnlineAt)
    assert.exists(server.nextPingAt)
  })

  test('le pic ne redescend jamais', async ({ assert }) => {
    const server = serverWith({ peakPlayerCount: 500 })

    await ServerPingService.applyPing(server, ping, new Date())

    assert.equal(server.peakPlayerCount, 500)
  })

  test('un ping sans version conserve la version connue', async ({ assert }) => {
    const server = serverWith({ version: '1.20' })

    await ServerPingService.applyPing(server, { players: ping.players }, new Date())

    assert.equal(server.version, '1.20')
  })

  test('un ping échoué ne touche pas aux compteurs mais replanifie', async ({ assert }) => {
    const server = serverWith({ lastPlayerCount: 7 })

    const row = await ServerPingService.applyPing(server, null, new Date())

    assert.isNull(row.player_count)
    assert.isNull(row.max_count)
    assert.equal(server.lastPlayerCount, 7)
    assert.exists(server.nextPingAt)
  })
})
