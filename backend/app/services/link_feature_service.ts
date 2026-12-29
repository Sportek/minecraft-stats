import LinkPageException from '#exceptions/link_page_exception'
import LinkPage from '#models/link_page'
import type User from '#models/user'
import FrontendCacheService from '#services/frontend_cache_service'
import LinkDirectoryService from '#services/link_directory_service'
import LinkPageService from '#services/link_page_service'
import { DateTime } from 'luxon'

export default class LinkFeatureService {
  static async list() {
    const pages = await LinkPage.query()
      .whereNotNull('featured_at')
      .preload('handles', (handles) => handles.where('is_current', true))
      .orderBy('featured_at', 'desc')

    return Promise.all(
      pages.map(async (page) => ({
        id: page.id,
        handle: page.handles[0].handle,
        displayName: page.displayName,
        featuredAt: page.featuredAt,
        indexable: await LinkDirectoryService.isIndexable(page),
      }))
    )
  }

  static async feature(handle: string, admin: User): Promise<void> {
    const page = await LinkPageService.findByHandle(handle.toLowerCase())
    if (!page) throw new LinkPageException(404, 'notFound', 'handle')
    await this.save(page, DateTime.now(), admin.id)
  }

  static async unfeature(page: LinkPage): Promise<void> {
    await this.save(page, null, null)
  }

  private static async save(
    page: LinkPage,
    featuredAt: DateTime | null,
    featuredBy: number | null
  ) {
    await page.merge({ featuredAt, featuredBy }).save()
    await page.load('handles')
    await FrontendCacheService.revalidateLinkPages(page.handles.map((owned) => owned.handle))
  }
}
