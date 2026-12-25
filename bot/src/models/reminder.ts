import type { Language } from '../i18n/index.js'

export interface Reminder {
  userId: string
  serverId: number
  username: string
  language: Language
  /** The vote that the next reminder will follow. */
  votedAt: Date | null
}
