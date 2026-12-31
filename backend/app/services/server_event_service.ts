import type Server from '#models/server'
import { isRepeatVisit } from '#utils/visitor_dedupe'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import {
  SERVER_EVENT_SOURCES,
  SERVER_EVENT_TYPES,
  type ServerEventSource,
  type ServerEventType,
} from '../constants/server_event.js'

interface Visitor {
  ip: string | null
  userAgent: string
}

type Totals = Record<ServerEventType, number>

interface DailyRow {
  day: string
  type: ServerEventType
  source: ServerEventSource
  count: number
}

export default class ServerEventService {
  static async record(
    server: Server,
    type: ServerEventType,
    source: ServerEventSource,
    { ip, userAgent }: Visitor
  ) {
    if (await isRepeatVisit(`server:${server.id}:${type}`, ip, userAgent)) return

    await db.rawQuery(
      `INSERT INTO server_event_daily (server_id, date, type, source, count)
       VALUES (?, ?, ?, ?, 1)
       ON CONFLICT (server_id, date, type, source) DO UPDATE
       SET count = server_event_daily.count + 1`,
      [server.id, DateTime.utc().toISODate(), type, source]
    )
  }

  /** `days` of 0 means everything since the server started being tracked. */
  static async summary(server: Server, days: number) {
    const today = DateTime.utc().startOf('day')
    const trackedSince = await this.trackedSince(server)
    const from = days === 0 ? (trackedSince ?? today) : today.minus({ days: days - 1 })
    const rows = await this.rows(server, from, today.plus({ days: 1 }))
    const rowsByDay = Map.groupBy(rows, (row) => row.day)

    const length = Math.floor(today.diff(from, 'days').days) + 1
    const series = Array.from({ length }, (_, index) => {
      const date = from.plus({ days: index }).toISODate()!
      return { date, ...this.sum(rowsByDay.get(date) ?? []) }
    })

    // A period that started before tracking did would compare against missing data.
    const previousFrom = from.minus({ days })
    const previous =
      days > 0 && trackedSince && trackedSince <= previousFrom
        ? this.sum(await this.rows(server, previousFrom, from))
        : null

    const sources = SERVER_EVENT_SOURCES.map((source) => ({
      source,
      ...this.sum(rows.filter((row) => row.source === source)),
    }))

    return {
      trackedSince: trackedSince?.toISODate() ?? null,
      totals: this.sum(rows),
      previous,
      series,
      sources,
    }
  }

  // The first event of any server dates the launch of the tracking itself.
  private static async trackedSince(server: Server) {
    const first = await db
      .from('server_event_daily')
      .select(db.raw("to_char(min(date), 'YYYY-MM-DD') as day"))
      .first()
    if (!first?.day) return null

    const launch = DateTime.fromISO(first.day, { zone: 'utc' })
    const listed = server.createdAt.toUTC().startOf('day')
    return launch > listed ? launch : listed
  }

  private static rows(server: Server, from: DateTime, before: DateTime): Promise<DailyRow[]> {
    return db
      .from('server_event_daily')
      .where('server_id', server.id)
      .where('date', '>=', from.toISODate()!)
      .where('date', '<', before.toISODate()!)
      .select(db.raw("to_char(date, 'YYYY-MM-DD') as day"))
      .select('type', 'source', 'count')
  }

  private static sum(rows: DailyRow[]): Totals {
    const totals = Object.fromEntries(SERVER_EVENT_TYPES.map((type) => [type, 0])) as Totals
    for (const row of rows) totals[row.type] += row.count
    return totals
  }
}
