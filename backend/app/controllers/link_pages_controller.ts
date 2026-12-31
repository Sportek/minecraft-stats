import LinkPageService from '#services/link_page_service'
import LinkDirectoryService from '#services/link_directory_service'
import AnalyticsService from '#services/analytics_service'
import LinkStatsService from '#services/link_stats_service'
import { isRobot, normalizeSource } from '#utils/link_visitor'
import { LinkDirectoryValidator } from '#validators/link_page'
import { LinkEventValidator } from '#validators/link_stats'
import type { HttpContext } from '@adonisjs/core/http'

export default class LinkPagesController {
  /**
   * @index
   * @operationId listLinkPages
   * @tag LINK PAGES
   * @summary List the link pages search engines may index
   * @description A page qualifies with an avatar, a bio, 3 links, 7 days of age and no open report. `listed` says whether its owner wants it in the creator directory. With `serverId`, only listed pages showing that server.
   * @paramQuery serverId - Only pages with a block for this server - @type(number)
   * @paramQuery limit - Only the latest listed pages - @type(number)
   * @responseBody 200 - [{"handle": "novabuilds", "displayName": "NovaBuilds", "bio": "Survival builds", "avatarUrl": "", "locale": "en", "listed": true, "updatedAt": "", "server": {"id": 1, "name": "Demo", "imageUrl": ""}, "platforms": [{"id": 1, "name": "YouTube", "iconUrl": "", "color": "#ff0033"}]}]
   */
  async index({ request }: HttpContext) {
    const { serverId, limit } = await request.validateUsing(LinkDirectoryValidator)
    return LinkDirectoryService.list(serverId, limit)
  }

  /**
   * @show
   * @operationId getLinkPage
   * @tag LINK PAGES
   * @summary Get a public link page
   * @description Returns the published page behind a handle, with its visible blocks. An old handle returns the page too: `handle` is then the current one, which clients should redirect to.
   * @paramPath handle - The page handle - @type(string) @example(novabuilds) @required
   * @responseBody 200 - {"handle": "novabuilds", "displayName": "NovaBuilds", "bio": "Survival builds", "avatarUrl": "", "locale": "en", "theme": "auto", "accentColor": "#22c55e", "indexable": true, "blocks": [{"id": 1, "type": "link", "title": "YouTube channel", "description": "", "imageUrl": "", "highlighted": false, "badge": "", "server": {}, "youtube": {"channelId": "", "name": "", "videos": [{"id": "", "title": "", "url": "", "publishedAt": "", "views": 120}]}, "twitch": {}, "items": [{"id": 1, "label": "", "url": "https://youtube.com/@novabuilds", "platform": {"id": 1, "name": "YouTube", "iconUrl": "", "color": "#ff0033"}}]}]}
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
    return {
      ...(await LinkPageService.serializeForPublic(page)),
      indexable: await LinkDirectoryService.isIndexable(page),
    }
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
