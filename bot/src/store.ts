import pg from 'pg'
import type { Config } from './config.js'
import type { Language } from './i18n/index.js'

export interface GuildSettings {
  language: Language | null
  serverId: number | null
}

export interface Panel {
  guildId: string
  channelId: string
  messageId: string
  serverId: number
}

// A schema of its own: the backend's migrations and schema generation never see these tables.
const MIGRATION = `
  CREATE SCHEMA IF NOT EXISTS discord_bot;
  CREATE TABLE IF NOT EXISTS discord_bot.guild_settings (
    guild_id TEXT PRIMARY KEY,
    language TEXT,
    server_id INTEGER
  );
  CREATE TABLE IF NOT EXISTS discord_bot.status_panels (
    message_id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    server_id INTEGER NOT NULL
  );
`

export class Store {
  private constructor(private readonly pool: pg.Pool) {}

  static async connect(database: Config['database']) {
    const pool = new pg.Pool({ ...database, max: 5 })
    pool.on('error', (error) => console.error('Database connection lost:', error))
    await pool.query(MIGRATION)
    return new Store(pool)
  }

  close() {
    return this.pool.end()
  }

  async settings(guildId: string): Promise<GuildSettings> {
    const { rows } = await this.pool.query<GuildSettings>(
      'SELECT language, server_id AS "serverId" FROM discord_bot.guild_settings WHERE guild_id = $1',
      [guildId]
    )
    return rows[0] ?? { language: null, serverId: null }
  }

  async setLanguage(guildId: string, language: Language) {
    await this.pool.query(
      `INSERT INTO discord_bot.guild_settings (guild_id, language) VALUES ($1, $2)
       ON CONFLICT (guild_id) DO UPDATE SET language = excluded.language`,
      [guildId, language]
    )
  }

  async setServer(guildId: string, serverId: number) {
    await this.pool.query(
      `INSERT INTO discord_bot.guild_settings (guild_id, server_id) VALUES ($1, $2)
       ON CONFLICT (guild_id) DO UPDATE SET server_id = excluded.server_id`,
      [guildId, serverId]
    )
  }

  async panels(guildId?: string): Promise<Panel[]> {
    const { rows } = await this.pool.query<Panel>(
      `SELECT guild_id AS "guildId", channel_id AS "channelId", message_id AS "messageId",
              server_id AS "serverId"
       FROM discord_bot.status_panels
       WHERE $1::text IS NULL OR guild_id = $1`,
      [guildId ?? null]
    )
    return rows
  }

  async addPanel({ guildId, channelId, messageId, serverId }: Panel) {
    await this.pool.query(
      'INSERT INTO discord_bot.status_panels (message_id, guild_id, channel_id, server_id) VALUES ($1, $2, $3, $4)',
      [messageId, guildId, channelId, serverId]
    )
  }

  async removePanel(messageId: string) {
    await this.pool.query('DELETE FROM discord_bot.status_panels WHERE message_id = $1', [messageId])
  }

  async removeGuild(guildId: string) {
    await this.pool.query('DELETE FROM discord_bot.status_panels WHERE guild_id = $1', [guildId])
    await this.pool.query('DELETE FROM discord_bot.guild_settings WHERE guild_id = $1', [guildId])
  }
}
