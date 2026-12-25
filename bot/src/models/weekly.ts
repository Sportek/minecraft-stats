export interface WeeklySubscription {
  guildId: string
  channelId: string
  /** The last week that was posted, or skipped at subscription. */
  week: string
}
