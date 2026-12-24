import type { Database } from '../database/database.js'
import type { Language } from '../i18n/index.js'
import type { GuildSettings } from '../models/guild_settings.js'

export class GuildSettingsRepository {
  constructor(private readonly database: Database) {}

  async find(guildId: string): Promise<GuildSettings> {
    const { rows } = await this.database.query<GuildSettings>(
      'SELECT language, server_id AS "serverId" FROM discord_bot.guild_settings WHERE guild_id = $1',
      [guildId]
    )
    return rows[0] ?? { language: null, serverId: null }
  }

  async saveLanguage(guildId: string, language: Language) {
    await this.database.query(
      `INSERT INTO discord_bot.guild_settings (guild_id, language) VALUES ($1, $2)
       ON CONFLICT (guild_id) DO UPDATE SET language = excluded.language`,
      [guildId, language]
    )
  }

  async saveServer(guildId: string, serverId: number) {
    await this.database.query(
      `INSERT INTO discord_bot.guild_settings (guild_id, server_id) VALUES ($1, $2)
       ON CONFLICT (guild_id) DO UPDATE SET server_id = excluded.server_id`,
      [guildId, serverId]
    )
  }

  async delete(guildId: string) {
    await this.database.query('DELETE FROM discord_bot.guild_settings WHERE guild_id = $1', [
      guildId,
    ])
  }
}
