import LinkPage from '#models/link_page'
import { DateTime } from 'luxon'
import { INDEXABLE_MIN_AGE_DAYS, INDEXABLE_MIN_LINKS } from '../constants/link_page.js'

export default class LinkDirectoryService {
  static async isIndexable(page: LinkPage): Promise<boolean> {
    const found = await this.indexable().where('id', page.id).first()
    return found !== null
  }

  /** Every indexable page; `serverId` or `limit` keep only the listed ones. */
  static async list(serverId?: number, limit?: number) {
    const query = this.withProfile(this.indexable()).orderBy('updated_at', 'desc')
    if (serverId) {
      query
        .where('listed_in_directory', true)
        .whereHas('blocks', (blocks) =>
          blocks
            .whereNull('archived_at')
            .where('visible', true)
            .where('type', 'server')
            .where('server_id', serverId)
        )
    }
    if (limit) query.where('listed_in_directory', true).limit(limit)
    const pages = await query
    return pages.map((page) => this.serialize(page))
  }

  /** The listed page with the most views over the last `days` days, if any was viewed. */
  static async mostViewed(days: number) {
    const since = DateTime.utc()
      .startOf('day')
      .minus({ days: days - 1 })
      .toISODate()!
    const views = `(select coalesce(sum(views), 0) from link_page_daily
      where link_page_id = link_pages.id and dimension = 'source' and date >= ?)`
    const page = await this.withProfile(this.indexable())
      .where('listed_in_directory', true)
      .whereRaw(`${views} > 0`, [since])
      .orderByRaw(`${views} desc, link_pages.id`, [since])
      .first()
    if (!page) return null
    const links = page.blocks
      .flatMap((block) => block.items)
      .slice(0, 3)
      .map(({ id, label, url, platform }) => ({
        id,
        label,
        url,
        platform: platform && {
          id: platform.id,
          name: platform.name,
          iconUrl: platform.iconUrl,
          color: platform.color,
        },
      }))
    return { ...this.serialize(page), links }
  }

  private static withProfile(query: ReturnType<typeof LinkDirectoryService.indexable>) {
    return query
      .preload('handles', (handles) => handles.where('is_current', true))
      .preload('blocks', (blocks) =>
        blocks
          .whereNull('archived_at')
          .where('visible', true)
          .orderBy('position')
          .preload('server')
          .preload('items', (items) =>
            items.whereNull('archived_at').orderBy('position').preload('platform')
          )
      )
  }

  /** An admin can feature a page before it is complete, but never past moderation. */
  private static indexable() {
    return LinkPage.query()
      .whereNotNull('published_at')
      .whereNull('suspended_at')
      .whereHas('user', (user) => user.whereNull('blacklisted_at'))
      .whereDoesntHave('reports', (reports) => reports.where('status', 'open'))
      .where((page) =>
        page.whereNotNull('featured_at').orWhere((complete) =>
          complete
            .whereNotNull('avatar_url')
            .whereNotNull('bio')
            .where(
              'created_at',
              '<=',
              DateTime.now().minus({ days: INDEXABLE_MIN_AGE_DAYS }).toSQL()!
            )
            .whereRaw(
              `(select count(*) from link_items
                join link_blocks on link_blocks.id = link_items.link_block_id
                where link_blocks.link_page_id = link_pages.id and link_blocks.visible
                  and link_blocks.archived_at is null and link_items.archived_at is null) >= ?`,
              [INDEXABLE_MIN_LINKS]
            )
        )
      )
  }

  private static serialize(page: LinkPage) {
    const platforms = page.blocks
      .flatMap((block) => block.items)
      .flatMap((item) => (item.platform ? [item.platform] : []))
    const unique = new Map(platforms.map((platform) => [platform.id, platform]))
    const server = page.blocks.map((block) => block.server).find((shown) => shown?.isPublic)
    return {
      handle: page.handles[0].handle,
      displayName: page.displayName,
      bio: page.bio,
      avatarUrl: page.avatarUrl,
      locale: page.locale,
      listed: page.listedInDirectory,
      updatedAt: page.updatedAt,
      server: server ? { id: server.id, name: server.name, imageUrl: server.imageUrl } : null,
      platforms: [...unique.values()].map(({ id, name, iconUrl, color }) => ({
        id,
        name,
        iconUrl,
        color,
      })),
    }
  }
}
