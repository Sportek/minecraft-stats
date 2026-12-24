import { toLanguage, type Language } from '../i18n/index.js'
import type { GuildSettingsRepository } from '../repositories/guild_settings_repository.js'
import type { PanelRepository } from '../repositories/panel_repository.js'

export class GuildService {
  constructor(
    private readonly settings: GuildSettingsRepository,
    private readonly panels: PanelRepository
  ) {}

  async language(guildId: string): Promise<Language> {
    return (await this.settings.find(guildId)).language ?? 'en'
  }

  async defaultServerId(guildId: string) {
    return (await this.settings.find(guildId)).serverId
  }

  setLanguage(guildId: string, language: Language) {
    return this.settings.saveLanguage(guildId, language)
  }

  setDefaultServer(guildId: string, serverId: number) {
    return this.settings.saveServer(guildId, serverId)
  }

  async welcome(guildId: string, locale: string) {
    if (!(await this.settings.find(guildId)).language) {
      await this.settings.saveLanguage(guildId, toLanguage(locale))
    }
  }

  async forget(guildId: string) {
    await this.panels.deleteByGuild(guildId)
    await this.settings.delete(guildId)
  }
}
