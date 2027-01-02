export const SERVER_EVENT_TYPES = ['copy', 'website'] as const

export type ServerEventType = (typeof SERVER_EVENT_TYPES)[number]

export const SERVER_EVENT_SOURCES = [
  'server',
  'rankings',
  'home',
  'compare',
  'creator',
  'other',
] as const

export type ServerEventSource = (typeof SERVER_EVENT_SOURCES)[number]
