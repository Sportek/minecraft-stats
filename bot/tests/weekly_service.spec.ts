import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { WeeklySubscription } from '../src/models/weekly.js'
import type { WeeklyRepository } from '../src/repositories/weekly_repository.js'
import type { GuildService } from '../src/services/guild_service.js'
import { currentWeek, WeeklyService } from '../src/services/weekly_service.js'

const at = (date: string) => new Date(date).getTime()

test('starts a new week on Monday at 16:00 UTC', () => {
  assert.equal(currentWeek(at('2026-01-05T15:59:00Z')), '2025-12-29')
  assert.equal(currentWeek(at('2026-01-05T16:00:00Z')), '2026-01-05')
  assert.equal(currentWeek(at('2026-01-11T23:00:00Z')), '2026-01-05')
})

test('posts once a week to each channel that is due', async () => {
  let stored: WeeklySubscription = { guildId: 'g', channelId: 'c', week: '2025-12-29' }
  let posted = 0
  const service = new WeeklyService(
    {
      all: async () => [stored],
      save: async (subscription: WeeklySubscription) => void (stored = subscription),
    } as unknown as WeeklyRepository,
    { language: async () => 'en' } as unknown as GuildService,
    { publish: async () => (posted++, 'published') }
  )

  await service.publishDue(at('2026-01-05T17:00:00Z'))
  await service.publishDue(at('2026-01-06T17:00:00Z'))

  assert.equal(posted, 1)
})
