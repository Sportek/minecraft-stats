import LinkBlock from '#models/link_block'
import type LinkPage from '#models/link_page'
import env from '#start/env'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import redis from '@adonisjs/redis/services/main'
import { createHmac } from 'node:crypto'
import { DateTime } from 'luxon'
import { deviceOf } from '#utils/link_visitor'

const DEDUPE_SECONDS = 30 * 60
const MAX_SOURCES_PER_DAY = 50
// Above the 50 blocks of 10 links a page can hold, so that every button on it gets its count.
const MAX_CLICKED_LINKS = 600

export interface LinkEvent {
  type: 'view' | 'click'
  source: string
  blockId?: number
  itemId?: number
  ip: string | null
  userAgent: string
  country: string | null
}

interface Counts {
  value: string
  views: number
  clicks: number
}

export default class LinkStatsService {
  static async record(page: LinkPage, event: LinkEvent): Promise<void> {
    const isClick = event.type === 'click'
    if (isClick && !(await this.isOnPage(page, event.blockId, event.itemId))) return

    // A view counts once per source: coming back through another `?src=` is a new one.
    const target = isClick ? `${event.blockId}:${event.itemId ?? 0}` : `view:${event.source}`
    if (await this.isRepeat(page, event, target)) return

    const date = DateTime.utc().toISODate()
    const source = await this.cappedSource(page, date, event.source)
    const views = isClick ? 0 : 1
    const clicks = isClick ? 1 : 0
    const dimensions = {
      source,
      country: event.country ?? 'unknown',
      device: deviceOf(event.userAgent),
    }

    await db.transaction(async (trx) => {
      for (const [dimension, value] of Object.entries(dimensions)) {
        await trx.rawQuery(
          `INSERT INTO link_page_daily (link_page_id, date, dimension, value, views, clicks)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (link_page_id, date, dimension, value) DO UPDATE
           SET views = link_page_daily.views + EXCLUDED.views,
               clicks = link_page_daily.clicks + EXCLUDED.clicks`,
          [page.id, date, dimension, value, views, clicks]
        )
      }
      if (!isClick) return
      await trx.rawQuery(
        `INSERT INTO link_click_daily (link_block_id, link_item_id, date, source, clicks)
         VALUES (?, ?, ?, ?, 1)
         ON CONFLICT (link_block_id, link_item_id, date, source) DO UPDATE
         SET clicks = link_click_daily.clicks + 1`,
        [event.blockId!, event.itemId ?? 0, date, source]
      )
    })
  }

  /** `days` of 0 means everything since the page was created. */
  static async summary(page: LinkPage, days: number) {
    const today = DateTime.utc().startOf('day')
    const created = page.createdAt.toUTC().startOf('day')
    const from = days === 0 ? created : today.minus({ days: days - 1 })
    const since = from.toISODate()!

    const rows = await db
      .from('link_page_daily')
      .where('link_page_id', page.id)
      .where('date', '>=', since)
      .select('dimension', 'value')
      .select(db.raw("to_char(date, 'YYYY-MM-DD') as day"))
      .select('views', 'clicks')
    const bySource = rows.filter((row) => row.dimension === 'source')

    const byDay = new Map(this.total(bySource, (row) => row.day).map((day) => [day.value, day]))
    const length = Math.floor(today.diff(from, 'days').days) + 1
    const series = Array.from({ length }, (_, index) => {
      const date = from.plus({ days: index }).toISODate()!
      return { date, views: byDay.get(date)?.views ?? 0, clicks: byDay.get(date)?.clicks ?? 0 }
    })

    const breakdown = (dimension: string) =>
      this.total(
        rows.filter((row) => row.dimension === dimension),
        (row) => row.value
      ).sort((a, b) => b.views - a.views || b.clicks - a.clicks)

    return {
      totals: this.sum(series),
      previous: days === 0 ? null : await this.previousTotals(page, from, days),
      series,
      sources: breakdown('source'),
      countries: breakdown('country'),
      devices: breakdown('device'),
      links: await this.clickedLinks(page, since),
    }
  }

  private static async previousTotals(page: LinkPage, from: DateTime, days: number) {
    const rows = await db
      .from('link_page_daily')
      .where('link_page_id', page.id)
      .where('dimension', 'source')
      .where('date', '>=', from.minus({ days }).toISODate()!)
      .where('date', '<', from.toISODate()!)
      .select('views', 'clicks')
    return this.sum(rows)
  }

  private static sum(rows: { views: number; clicks: number }[]) {
    return {
      views: rows.reduce((total, row) => total + row.views, 0),
      clicks: rows.reduce((total, row) => total + row.clicks, 0),
    }
  }

  private static total<T extends { views: number; clicks: number }>(
    rows: T[],
    key: (row: T) => string
  ): Counts[] {
    const groups = Map.groupBy(rows, key)
    return [...groups].map(([value, group]) => ({ value, ...this.sum(group) }))
  }

  private static async clickedLinks(page: LinkPage, since: string) {
    const rows: { link_block_id: number; link_item_id: number; clicks: string }[] = await db
      .from('link_click_daily')
      .join('link_blocks', 'link_blocks.id', 'link_click_daily.link_block_id')
      .where('link_blocks.link_page_id', page.id)
      .where('date', '>=', since)
      .groupBy('link_block_id', 'link_item_id')
      .select('link_block_id', 'link_item_id')
      .sum('clicks as clicks')
      .orderBy('clicks', 'desc')
      .limit(MAX_CLICKED_LINKS)

    const blocks = await LinkBlock.query()
      .whereIn(
        'id',
        rows.map((row) => row.link_block_id)
      )
      .preload('server')
      .preload('items', (items) => items.preload('platform'))
    const blocksById = new Map(blocks.map((block) => [block.id, block]))

    return rows.map((row) => {
      const block = blocksById.get(row.link_block_id)!
      const item = block.items.find((candidate) => candidate.id === row.link_item_id)
      const blockName = block.title ?? block.server?.name
      // A card holds several buttons: its title alone would not tell them apart.
      const itemName = item?.label ?? (block.type === 'link' ? blockName : item?.platform?.name)
      return {
        blockId: block.id,
        itemId: item?.id ?? null,
        label: itemName ?? item?.url ?? blockName ?? '',
        context: block.type === 'card' ? (block.title ?? null) : null,
        clicks: Number(row.clicks),
      }
    })
  }

  private static async isOnPage(page: LinkPage, blockId?: number, itemId?: number) {
    if (!blockId) return false
    const block = await LinkBlock.query()
      .where('id', blockId)
      .where('link_page_id', page.id)
      .where('visible', true)
      .whereNull('archived_at')
      .preload('items', (items) => items.whereNull('archived_at'))
      .first()
    if (!block) return false
    if (itemId === undefined) return block.type === 'server'
    return block.items.some((item) => item.id === itemId)
  }

  // Only a salted fingerprint is kept, and only for the deduplication window.
  private static async isRepeat(page: LinkPage, event: LinkEvent, target: string) {
    const fingerprint = createHmac('sha256', env.get('APP_KEY'))
      .update(`${event.ip ?? ''}|${event.userAgent}`)
      .digest('hex')
    try {
      const key = `mcstats:link:${page.id}:${target}:${fingerprint}`
      return (await redis.set(key, '1', 'EX', DEDUPE_SECONDS, 'NX')) === null
    } catch (error) {
      logger.warn({ err: error.message }, 'LINK STATS: deduplication unavailable')
      return false
    }
  }

  // Keeps someone from drowning a creator's table with made-up `?src=` values.
  private static async cappedSource(page: LinkPage, date: string, source: string) {
    const known: { value: string }[] = await db
      .from('link_page_daily')
      .where('link_page_id', page.id)
      .where('date', date)
      .where('dimension', 'source')
      .select('value')
    const isNew = !known.some((row) => row.value === source)
    return isNew && known.length >= MAX_SOURCES_PER_DAY ? 'other' : source
  }
}
