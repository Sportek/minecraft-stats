export interface AlertState {
  online: boolean
  peak: number
  recordAlertedAt: Date | null
}

export interface Alert extends AlertState {
  guildId: string
  channelId: string
  serverId: number
}

export type AlertEvent = 'offline' | 'online' | 'record'
