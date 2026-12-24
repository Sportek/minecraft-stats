import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { Language } from './i18n.js'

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

export class Store {
  private readonly db: DatabaseSync

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
    this.db = new DatabaseSync(path)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS guild_settings (
        guild_id TEXT PRIMARY KEY,
        language TEXT,
        server_id INTEGER
      );
      CREATE TABLE IF NOT EXISTS status_panels (
        message_id TEXT PRIMARY KEY,
        guild_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        server_id INTEGER NOT NULL
      );
    `)
  }

  settings(guildId: string): GuildSettings {
    const row = this.db
      .prepare('SELECT language, server_id AS serverId FROM guild_settings WHERE guild_id = ?')
      .get(guildId) as GuildSettings | undefined
    return { language: row?.language ?? null, serverId: row?.serverId ?? null }
  }

  setLanguage(guildId: string, language: Language) {
    this.db
      .prepare(
        `INSERT INTO guild_settings (guild_id, language) VALUES (?, ?)
         ON CONFLICT (guild_id) DO UPDATE SET language = excluded.language`
      )
      .run(guildId, language)
  }

  setServer(guildId: string, serverId: number) {
    this.db
      .prepare(
        `INSERT INTO guild_settings (guild_id, server_id) VALUES (?, ?)
         ON CONFLICT (guild_id) DO UPDATE SET server_id = excluded.server_id`
      )
      .run(guildId, serverId)
  }

  panels(guildId?: string): Panel[] {
    const select =
      'SELECT guild_id AS guildId, channel_id AS channelId, message_id AS messageId, server_id AS serverId FROM status_panels'
    const rows = guildId
      ? this.db.prepare(`${select} WHERE guild_id = ?`).all(guildId)
      : this.db.prepare(select).all()
    return rows as unknown as Panel[]
  }

  addPanel({ guildId, channelId, messageId, serverId }: Panel) {
    this.db
      .prepare(
        'INSERT INTO status_panels (message_id, guild_id, channel_id, server_id) VALUES (?, ?, ?, ?)'
      )
      .run(messageId, guildId, channelId, serverId)
  }

  removePanel(messageId: string) {
    this.db.prepare('DELETE FROM status_panels WHERE message_id = ?').run(messageId)
  }

  removeGuild(guildId: string) {
    this.db.prepare('DELETE FROM status_panels WHERE guild_id = ?').run(guildId)
    this.db.prepare('DELETE FROM guild_settings WHERE guild_id = ?').run(guildId)
  }
}
