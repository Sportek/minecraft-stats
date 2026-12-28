import LinkPage from '#models/link_page'
import LinkModerationService from '#services/link_moderation_service'
import type { HttpContext } from '@adonisjs/core/http'

export default class AdminLinkPagesController {
  /**
   * @index
   * @operationId listReportedLinkPages
   * @tag LINK PAGES_ADMIN
   * @summary List reported and suspended link pages (admin or support)
   * @responseBody 200 - [{"id": 1, "handle": "novabuilds", "displayName": "NovaBuilds", "bio": "", "locale": "en", "owner": {"id": 2, "username": "nova"}, "suspendedAt": "", "links": ["https://youtube.com/@novabuilds"], "reports": [{"id": 1, "reason": "phishing", "details": "Fake login page", "createdAt": "2026-12-28T12:00:00.000Z"}]}]
   */
  async index() {
    return LinkModerationService.queue()
  }

  /**
   * @suspend
   * @operationId suspendLinkPage
   * @tag LINK PAGES_ADMIN
   * @summary Take a link page offline and close its reports (admin or support)
   * @paramPath id - The page id - @type(number) @required
   * @responseBody 204 - {}
   * @responseBody 404 - {"errors": [{"message": "Row not found"}]}
   */
  async suspend({ params, auth, response }: HttpContext) {
    const page = await LinkPage.findOrFail(params.id)
    await LinkModerationService.suspend(page, auth.getUserOrFail())
    return response.noContent()
  }

  /**
   * @restore
   * @operationId restoreLinkPage
   * @tag LINK PAGES_ADMIN
   * @summary Put a suspended link page back online (admin or support)
   * @paramPath id - The page id - @type(number) @required
   * @responseBody 204 - {}
   * @responseBody 404 - {"errors": [{"message": "Row not found"}]}
   */
  async restore({ params, response }: HttpContext) {
    await LinkModerationService.restore(await LinkPage.findOrFail(params.id))
    return response.noContent()
  }

  /**
   * @dismiss
   * @operationId dismissLinkPageReports
   * @tag LINK PAGES_ADMIN
   * @summary Close the reports of a page without suspending it (admin or support)
   * @paramPath id - The page id - @type(number) @required
   * @responseBody 204 - {}
   * @responseBody 404 - {"errors": [{"message": "Row not found"}]}
   */
  async dismiss({ params, auth, response }: HttpContext) {
    const page = await LinkPage.findOrFail(params.id)
    await LinkModerationService.resolveReports(page, auth.getUserOrFail())
    return response.noContent()
  }
}
