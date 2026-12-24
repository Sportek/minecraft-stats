import type { Language } from '../i18n/index.js'

export interface GuildSettings {
  language: Language | null
  serverId: number | null
  /** Commands answer in the guild language instead of each member's. */
  forceLanguage: boolean
}
