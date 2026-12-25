import type { Database } from '../database/database.js'
import type { Reminder } from '../models/reminder.js'

const SELECT_REMINDERS = `
  SELECT user_id AS "userId", server_id AS "serverId", username, language,
         voted_at AS "votedAt"
  FROM discord_bot.vote_reminders
`

export class ReminderRepository {
  constructor(private readonly database: Database) {}

  async all() {
    const { rows } = await this.database.query<Reminder>(SELECT_REMINDERS)
    return rows
  }

  async findByUser(userId: string) {
    const { rows } = await this.database.query<Reminder>(`${SELECT_REMINDERS} WHERE user_id = $1`, [
      userId,
    ])
    return rows
  }

  async save({ userId, serverId, username, language, votedAt }: Reminder) {
    await this.database.query(
      `INSERT INTO discord_bot.vote_reminders (user_id, server_id, username, language, voted_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, server_id) DO UPDATE
       SET username = excluded.username, language = excluded.language,
           voted_at = excluded.voted_at`,
      [userId, serverId, username, language, votedAt]
    )
  }

  async delete({ userId, serverId }: Reminder) {
    await this.database.query(
      'DELETE FROM discord_bot.vote_reminders WHERE user_id = $1 AND server_id = $2',
      [userId, serverId]
    )
  }

  async deleteByUser(userId: string) {
    const { rowCount } = await this.database.query(
      'DELETE FROM discord_bot.vote_reminders WHERE user_id = $1',
      [userId]
    )
    return rowCount ?? 0
  }
}
