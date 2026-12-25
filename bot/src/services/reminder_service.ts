import { setTimeout as sleep } from 'node:timers/promises'
import { ApiError } from '../clients/stats_api.js'
import type { Reminder } from '../models/reminder.js'
import type { Server } from '../models/server.js'
import type { ReminderRepository } from '../repositories/reminder_repository.js'
import type { ServerService } from './server_service.js'

export const MAX_REMINDERS_PER_USER = 5

const COOLDOWN_MS = 90 * 60_000
// Keeps the vote checks well under the public rate limit.
const DELAY_BETWEEN_CHECKS_MS = 1000

export interface ReminderPublisher {
  publish(reminder: Reminder, server: Server): Promise<'published' | 'missing' | 'failed'>
}

export class ReminderService {
  constructor(
    private readonly reminders: ReminderRepository,
    private readonly servers: ServerService,
    private readonly publisher: ReminderPublisher,
    private readonly delayMs = DELAY_BETWEEN_CHECKS_MS
  ) {}

  async isFull(userId: string, serverId: number) {
    const existing = await this.reminders.findByUser(userId)
    return (
      existing.length >= MAX_REMINDERS_PER_USER &&
      !existing.some((reminder) => reminder.serverId === serverId)
    )
  }

  async subscribe(reminder: Omit<Reminder, 'votedAt'>) {
    const votedAt = await this.servers.lastVote(reminder.serverId, reminder.username)
    await this.reminders.save({ ...reminder, votedAt })
  }

  removeAll(userId: string) {
    return this.reminders.deleteByUser(userId)
  }

  async check(now = Date.now()) {
    for (const reminder of await this.reminders.all()) {
      try {
        await this.checkOne(reminder, now)
      } catch (error) {
        if (error instanceof ApiError && error.isGone) await this.reminders.delete(reminder)
        else console.warn(`Vote reminder for server ${reminder.serverId} not checked:`, error)
      }
      await sleep(this.delayMs)
    }
  }

  private async checkOne(reminder: Reminder, now: number) {
    const { votedAt, serverId, username } = reminder
    if (votedAt && now - votedAt.getTime() >= COOLDOWN_MS) {
      const server = await this.servers.find(serverId)
      const outcome = await this.publisher.publish(reminder, server)
      if (outcome === 'missing') return this.reminders.delete(reminder)
      if (outcome === 'published') await this.reminders.save({ ...reminder, votedAt: null })
      return
    }

    if (votedAt) return
    const latest = await this.servers.lastVote(serverId, username)
    if (latest) await this.reminders.save({ ...reminder, votedAt: latest })
  }
}
