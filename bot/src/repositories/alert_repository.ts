import type { Database } from '../database/database.js'
import type { Alert } from '../models/alert.js'

const SELECT_ALERTS = `
  SELECT guild_id AS "guildId", channel_id AS "channelId", server_id AS "serverId",
         online, peak, record_alerted_at AS "recordAlertedAt"
  FROM discord_bot.alerts
`

export class AlertRepository {
  constructor(private readonly database: Database) {}

  async all() {
    const { rows } = await this.database.query<Alert>(SELECT_ALERTS)
    return rows
  }

  async findByGuild(guildId: string) {
    const { rows } = await this.database.query<Alert>(`${SELECT_ALERTS} WHERE guild_id = $1`, [
      guildId,
    ])
    return rows
  }

  async save(alert: Alert) {
    await this.database.query(
      `INSERT INTO discord_bot.alerts
         (guild_id, channel_id, server_id, online, peak, record_alerted_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (guild_id, server_id) DO UPDATE
       SET channel_id = excluded.channel_id, online = excluded.online, peak = excluded.peak,
           record_alerted_at = excluded.record_alerted_at`,
      [
        alert.guildId,
        alert.channelId,
        alert.serverId,
        alert.online,
        alert.peak,
        alert.recordAlertedAt,
      ]
    )
  }

  async delete({ guildId, serverId }: Alert) {
    await this.database.query(
      'DELETE FROM discord_bot.alerts WHERE guild_id = $1 AND server_id = $2',
      [guildId, serverId]
    )
  }

  async deleteByGuild(guildId: string) {
    const { rowCount } = await this.database.query(
      'DELETE FROM discord_bot.alerts WHERE guild_id = $1',
      [guildId]
    )
    return rowCount ?? 0
  }
}
