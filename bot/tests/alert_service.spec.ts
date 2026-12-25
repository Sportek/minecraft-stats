import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Alert, AlertEvent } from '../src/models/alert.js'
import type { Server } from '../src/models/server.js'
import type { AlertRepository } from '../src/repositories/alert_repository.js'
import { AlertService, detectEvents } from '../src/services/alert_service.js'
import type { GuildService } from '../src/services/guild_service.js'
import type { ServerService } from '../src/services/server_service.js'

const now = new Date('2026-01-10T12:00:00Z')
const server = (lastStatsAt: Date, peakPlayerCount: number) =>
  ({ id: 1, lastStatsAt: lastStatsAt.toISOString(), peakPlayerCount }) as Server
const state = { online: true, peak: 100, recordAlertedAt: null }

test('reports status changes and new records once', () => {
  const stale = new Date(now.getTime() - 60 * 60_000)

  assert.deepEqual(detectEvents(state, server(now, 100), now).events, [])
  assert.deepEqual(detectEvents(state, server(stale, 100), now).events, ['offline'])
  assert.deepEqual(detectEvents({ ...state, online: false }, server(now, 100), now).events, [
    'online',
  ])

  const record = detectEvents(state, server(now, 120), now)
  assert.deepEqual(record.events, ['record'])
  assert.deepEqual(detectEvents(record.state, server(now, 130), now).events, [])
})

test('retries a failed alert and drops the one whose channel is gone', async () => {
  const alert = (guildId: string): Alert => ({
    ...state,
    guildId,
    channelId: 'c',
    serverId: 1,
  })
  const saved: string[] = []
  const deleted: string[] = []
  const service = new AlertService(
    {
      all: async () => [alert('sent'), alert('failed'), alert('missing')],
      save: async ({ guildId }: Alert) => void saved.push(guildId),
      delete: async ({ guildId }: Alert) => void deleted.push(guildId),
    } as unknown as AlertRepository,
    { language: async () => 'en' } as unknown as GuildService,
    { find: async () => server(new Date(0), 100) } as unknown as ServerService,
    {
      publish: async ({ guildId }, _language, _server, event: AlertEvent) => {
        assert.equal(event, 'offline')
        return guildId === 'sent' ? 'published' : (guildId as 'failed' | 'missing')
      },
    },
    0
  )

  await service.check()

  assert.deepEqual(saved, ['sent'])
  assert.deepEqual(deleted, ['missing'])
})
