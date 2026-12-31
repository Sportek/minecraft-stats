import vine from '@vinejs/vine'
import { SERVER_EVENT_SOURCES, SERVER_EVENT_TYPES } from '../constants/server_event.js'

export const ServerEventValidator = vine.compile(
  vine.object({
    type: vine.enum(SERVER_EVENT_TYPES),
    source: vine.enum(SERVER_EVENT_SOURCES).optional(),
  })
)

export const ServerEventStatsValidator = vine.compile(
  vine.object({
    days: vine.number().withoutDecimals().min(0).max(365).optional(),
  })
)
