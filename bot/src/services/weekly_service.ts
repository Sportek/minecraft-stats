import type { Language } from '../i18n/index.js'
import type { TopSort } from '../models/server.js'
import type { WeeklySubscription } from '../models/weekly.js'
import type { WeeklyRepository } from '../repositories/weekly_repository.js'
import type { GuildService } from './guild_service.js'

export const WEEKLY_SORTS: TopSort[] = ['players', 'trending']

// Mondays at 16:00 UTC, around noon in eastern North America.
const POSTING_OFFSET_MS = 16 * 60 * 60_000
const DAY_MS = 86_400_000

export interface WeeklyPublisher {
  publish(
    subscription: WeeklySubscription,
    language: Language
  ): Promise<'published' | 'missing' | 'failed'>
}

/** The date of the latest posting Monday. */
export function currentWeek(now = Date.now()) {
  const shifted = new Date(now - POSTING_OFFSET_MS)
  const sinceMonday = (shifted.getUTCDay() + 6) % 7
  return new Date(shifted.getTime() - sinceMonday * DAY_MS).toISOString().slice(0, 10)
}

export class WeeklyService {
  constructor(
    private readonly subscriptions: WeeklyRepository,
    private readonly guilds: GuildService,
    private readonly publisher: WeeklyPublisher
  ) {}

  subscribe(guildId: string, channelId: string) {
    return this.subscriptions.save({ guildId, channelId, week: currentWeek() })
  }

  remove(guildId: string) {
    return this.subscriptions.deleteByGuild(guildId)
  }

  async publishDue(now = Date.now()) {
    const week = currentWeek(now)
    const due = (await this.subscriptions.all()).filter((subscription) => subscription.week !== week)

    for (const subscription of due) {
      const language = await this.guilds.language(subscription.guildId)
      const outcome = await this.publisher.publish(subscription, language)
      if (outcome === 'missing') await this.remove(subscription.guildId)
      if (outcome === 'published') await this.subscriptions.save({ ...subscription, week })
    }
  }
}
