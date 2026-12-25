import type { Database } from '../database/database.js'
import type { Panel } from '../models/panel.js'

const SELECT_PANELS = `
  SELECT guild_id AS "guildId", channel_id AS "channelId", message_id AS "messageId",
         server_id AS "serverId"
  FROM discord_bot.status_panels
`

export class PanelRepository {
  constructor(private readonly database: Database) {}

  async all() {
    const { rows } = await this.database.query<Panel>(SELECT_PANELS)
    return rows
  }

  async findByGuild(guildId: string) {
    const { rows } = await this.database.query<Panel>(`${SELECT_PANELS} WHERE guild_id = $1`, [
      guildId,
    ])
    return rows
  }

  async create({ guildId, channelId, messageId, serverId }: Panel) {
    await this.database.query(
      'INSERT INTO discord_bot.status_panels (message_id, guild_id, channel_id, server_id) VALUES ($1, $2, $3, $4)',
      [messageId, guildId, channelId, serverId]
    )
  }

  async delete(messageId: string) {
    await this.database.query('DELETE FROM discord_bot.status_panels WHERE message_id = $1', [
      messageId,
    ])
  }

  async deleteByGuild(guildId: string) {
    const { rowCount } = await this.database.query(
      'DELETE FROM discord_bot.status_panels WHERE guild_id = $1',
      [guildId]
    )
    return rowCount ?? 0
  }
}
