import LinkPageService from '#services/link_page_service'
import AnalyticsService from '#services/analytics_service'
import LinkStatsService from '#services/link_stats_service'
import { isRobot, normalizeSource } from '#utils/link_visitor'
import { LinkEventValidator } from '#validators/link_stats'
import type { HttpContext } from '@adonisjs/core/http'

export default class LinkPagesController {
  /**
   * @show
   * @operationId getLinkPage
   * @tag LINK PAGES
   * @summary Get a public link page
   * @description Returns the published page behind a handle, with its visible blocks. An old handle returns the page too: `handle` is then the current one, which clients should redirect to.
   * @paramPath handle - The page handle - @type(string) @example(novabuilds) @required
   * @responseBody 200 - {"handle": "novabuilds", "displayName": "NovaBuilds", "bio": "Survival builds", "avatarUrl": "", "locale": "en", "theme": "auto", "accentColor": "#22c55e", "blocks": [{"id": 1, "type": "link", "title": "YouTube channel", "description": "", "imageUrl": "", "highlighted": false, "badge": "", "server": {}, "items": [{"id": 1, "label": "", "url": "https://youtube.com/@novabuilds", "platform": {"id": 1, "name": "YouTube", "iconUrl": "", "color": "#ff0033"}}]}]}
   * @responseBody 404 - {"errors": [{"message": "Page not found"}]}
   * @responseBody 410 - {"errors": [{"message": "This page is no longer available"}]}
   */
  async show({ params, response, i18n }: HttpContext) {
    const page = await LinkPageService.findByHandle(params.handle.toLowerCase())
    if (!page || !page.publishedAt) {
      return response.notFound({ errors: [{ message: i18n.t('messages.linkPages.notFound') }] })
    }
    if (page.suspendedAt || page.user.blacklistedAt) {
      return response.gone({ errors: [{ message: i18n.t('messages.linkPages.gone') }] })
    }
    return LinkPageService.serializeForPublic(page)
  }

  /**
   * @checkHandle
   * @operationId checkLinkHandle
   * @tag LINK PAGES
   * @summary Check whether a handle can be claimed
   * @paramPath handle - The wanted handle - @type(string) @example(novabuilds) @required
   * @responseBody 200 - {"handle": "novabuilds", "available": false, "reason": "taken"}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   */
  async checkHandle({ params, auth }: HttpContext) {
    const handle = params.handle.toLowerCase()
    const page = await LinkPageService.findByUser(auth.getUserOrFail().id)
    const reason = await LinkPageService.handleProblem(handle, page?.id)
    return { handle, available: reason === null, reason }
  }

  /**
   * @recordEvent
   * @operationId recordLinkPageEvent
   * @tag LINK PAGES
   * @summary Count a view or a click on a link page
   * @description Daily counters only: no cookie and no row per visitor. The same visitor counts once per 30 minutes and per button for clicks, per source for views. Always answers 204, even when the event is ignored.
   * @paramPath handle - The page handle - @type(string) @example(novabuilds) @required
   * @requestBody <LinkEventValidator>
   * @responseBody 204 - {}
   * @responseBody 422 - {"errors": [{"message": "Validation failed", "field": "type"}]}
   */
  async recordEvent({ params, request, response }: HttpContext) {
    const { src, ...event } = await request.validateUsing(LinkEventValidator)
    const userAgent = request.header('user-agent') ?? ''
    const page = await LinkPageService.findByHandle(params.handle.toLowerCase())
    if (page?.publishedAt && !page.suspendedAt && !isRobot(userAgent)) {
      await LinkStatsService.record(page, {
        ...event,
        source: normalizeSource(src),
        ip: AnalyticsService.realIp(request),
        userAgent,
        country: AnalyticsService.normalizeCountry(request.header('CF-IPCountry')),
      })
    }
    return response.noContent()
  }
}
