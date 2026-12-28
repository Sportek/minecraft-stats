import LinkPage from '#models/link_page'
import LinkPageReport from '#models/link_page_report'
import type User from '#models/user'
import FrontendCacheService from '#services/frontend_cache_service'
import LinkApprovalService from '#services/link_approval_service'
import WebhookService from '#services/webhook_service'
import WebRiskService from '#services/web_risk_service'
import env from '#start/env'
import { DateTime } from 'luxon'
import type { LinkReportReason } from '../constants/link_report.js'

// About 77,000 calls a month, which leaves room for saves under Google's free 100,000.
const DEFAULT_NIGHTLY_LIMIT = 2500

export default class LinkModerationService {
  static async report(page: LinkPage, reason: LinkReportReason, details?: string): Promise<void> {
    const alreadyFlagged = await LinkPageReport.query()
      .where('link_page_id', page.id)
      .where('status', 'open')
      .first()
    const report = await LinkPageReport.create({
      linkPageId: page.id,
      reason,
      details: details ?? null,
      status: 'open',
    })
    // Reports need no account: one alert per page until a moderator has looked.
    if (!alreadyFlagged) await WebhookService.notifyLinkPageReport(report, page)
  }

  /** Pages a moderator has something to do with: an open report, or a suspension to lift. */
  static async queue() {
    const open = await LinkPageReport.query().where('status', 'open').orderBy('created_at')
    const pages = await LinkPage.query()
      .whereNotNull('suspended_at')
      .orWhereIn(
        'id',
        open.map((report) => report.linkPageId)
      )
      .preload('user')
      .preload('handles')
      .preload('blocks', (blocks) =>
        blocks
          .whereNull('archived_at')
          .orderBy('position')
          .preload('items', (items) => items.whereNull('archived_at').orderBy('position'))
      )
      .orderBy('updated_at', 'desc')

    return pages.map((page) => ({
      id: page.id,
      handle: page.handles.find((handle) => handle.isCurrent)!.handle,
      displayName: page.displayName,
      bio: page.bio,
      locale: page.locale,
      owner: { id: page.user.id, username: page.user.username },
      suspendedAt: page.suspendedAt,
      links: page.blocks.flatMap((block) => block.items.map((item) => item.url)),
      reports: open
        .filter((report) => report.linkPageId === page.id)
        .map(({ id, reason, details, createdAt }) => ({ id, reason, details, createdAt })),
    }))
  }

  static async suspend(page: LinkPage, moderator: User): Promise<void> {
    await this.setSuspension(page, page.suspendedAt ?? DateTime.now())
    await this.resolveReports(page, moderator)
  }

  static async restore(page: LinkPage): Promise<void> {
    await this.setSuspension(page, null)
  }

  static async resolveReports(page: LinkPage, moderator: User): Promise<void> {
    await LinkPageReport.query()
      .where('link_page_id', page.id)
      .where('status', 'open')
      .update({ status: 'resolved', resolvedBy: moderator.id, resolvedAt: DateTime.now().toSQL() })
  }

  /** Suspends every live page holding a link that Google has since flagged. */
  static async recheckLinks(): Promise<number> {
    const links: { page_id: number; url: string }[] = await LinkPage.query()
      .whereNotNull('published_at')
      .whereNull('suspended_at')
      .join('link_blocks', 'link_blocks.link_page_id', 'link_pages.id')
      .join('link_items', 'link_items.link_block_id', 'link_blocks.id')
      .whereNull('link_blocks.archived_at')
      .whereNull('link_items.archived_at')
      .knexQuery.select('link_pages.id as page_id', 'link_items.url as url')

    const approved = await LinkApprovalService.approvedUrls()
    const unsafe = await WebRiskService.unsafeAmong(
      links.map((link) => link.url).filter((url) => !approved.has(url)),
      env.get('WEB_RISK_NIGHTLY_LIMIT') ?? DEFAULT_NIGHTLY_LIMIT
    )
    let suspended = 0
    for (const [pageId, found] of Map.groupBy(
      links.filter((link) => unsafe.has(link.url)),
      (link) => link.page_id
    )) {
      // A moderator who restored the page has already judged these addresses.
      const reviewed = await LinkPageReport.query()
        .where('link_page_id', pageId)
        .where('reason', 'unsafe_link')
        .where('status', 'resolved')
      const cleared = new Set(reviewed.flatMap((report) => report.details?.split('\n') ?? []))
      const urls = [...new Set(found.map((link) => link.url))].filter((url) => !cleared.has(url))
      if (urls.length === 0) continue

      const page = await LinkPage.findOrFail(pageId)
      await this.setSuspension(page, DateTime.now())
      await this.report(page, 'unsafe_link', urls.join('\n'))
      suspended++
    }
    return suspended
  }

  private static async setSuspension(page: LinkPage, suspendedAt: DateTime | null) {
    page.suspendedAt = suspendedAt
    await page.save()
    await page.load('handles')
    await FrontendCacheService.revalidateLinkPages(page.handles.map((owned) => owned.handle))
  }
}
