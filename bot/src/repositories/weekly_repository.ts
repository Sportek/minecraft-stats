import type { Database } from '../database/database.js'
import type { WeeklySubscription } from '../models/weekly.js'

export class WeeklyRepository {
  constructor(private readonly database: Database) {}

  async all() {
    const { rows } = await this.database.query<WeeklySubscription>(
      'SELECT guild_id AS "guildId", channel_id AS "channelId", week FROM discord_bot.weekly_rankings'
    )
    return rows
  }

  async save({ guildId, channelId, week }: WeeklySubscription) {
    await this.database.query(
      `INSERT INTO discord_bot.weekly_rankings (guild_id, channel_id, week) VALUES ($1, $2, $3)
       ON CONFLICT (guild_id) DO UPDATE
       SET channel_id = excluded.channel_id, week = excluded.week`,
      [guildId, channelId, week]
    )
  }

  async deleteByGuild(guildId: string) {
    const { rowCount } = await this.database.query(
      'DELETE FROM discord_bot.weekly_rankings WHERE guild_id = $1',
      [guildId]
    )
    return rowCount ?? 0
  }
}
