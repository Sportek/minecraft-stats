import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Reminder } from '../src/models/reminder.js'
import type { Server } from '../src/models/server.js'
import type { ReminderRepository } from '../src/repositories/reminder_repository.js'
import { ReminderService } from '../src/services/reminder_service.js'
import type { ServerService } from '../src/services/server_service.js'

test('reminds once the cooldown of the last vote is over', async () => {
  const vote = new Date('2026-01-10T12:00:00Z')
  let stored: Reminder = {
    userId: 'u',
    serverId: 1,
    username: 'Steve',
    language: 'en',
    votedAt: null,
  }
  const sent: string[] = []
  const service = new ReminderService(
    {
      all: async () => [stored],
      save: async (reminder: Reminder) => void (stored = reminder),
    } as unknown as ReminderRepository,
    {
      lastVote: async () => (sent.length ? null : vote),
      find: async () => ({ id: 1 }) as Server,
    } as unknown as ServerService,
    { publish: async ({ username }) => (sent.push(username), 'published') },
    0
  )
  const after = (minutes: number) => vote.getTime() + minutes * 60_000

  await service.check(after(5))
  await service.check(after(60))
  assert.deepEqual(sent, [])

  await service.check(after(90))
  await service.check(after(95))
  assert.deepEqual(sent, ['Steve'])
})
