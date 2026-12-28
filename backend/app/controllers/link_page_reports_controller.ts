import AnalyticsService from '#services/analytics_service'
import LinkModerationService from '#services/link_moderation_service'
import LinkPageService from '#services/link_page_service'
import TurnstileService from '#services/turnstile_service'
import { CreateLinkReportValidator } from '#validators/link_report'
import type { HttpContext } from '@adonisjs/core/http'

export default class LinkPageReportsController {
  /**
   * @store
   * @operationId reportLinkPage
   * @tag LINK PAGES
   * @summary Report a public link page
   * @description No account needed. A captcha token is required when Turnstile is configured.
   * @paramPath handle - The page handle - @type(string) @example(novabuilds) @required
   * @requestBody <CreateLinkReportValidator>
   * @responseBody 204 - {}
   * @responseBody 400 - {"errors": [{"message": "Anti-bot verification failed. Please try again."}]}
   * @responseBody 404 - {"errors": [{"message": "Page not found"}]}
   */
  async store({ params, request, response, i18n }: HttpContext) {
    const { reason, details, turnstileToken } =
      await request.validateUsing(CreateLinkReportValidator)
    const ip = AnalyticsService.realIp(request) ?? undefined
    if (!(await TurnstileService.verify(turnstileToken, ip))) {
      return response.badRequest({
        errors: [{ message: i18n.t('messages.linkPages.captchaFailed') }],
      })
    }

    const page = await LinkPageService.findByHandle(params.handle.toLowerCase())
    if (!page?.publishedAt || page.suspendedAt) {
      return response.notFound({ errors: [{ message: i18n.t('messages.linkPages.notFound') }] })
    }
    await LinkModerationService.report(page, reason, details)
    return response.noContent()
  }
}
