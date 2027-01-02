import LinkPage from '#models/link_page'
import LinkFeatureService from '#services/link_feature_service'
import { FeatureLinkPageValidator } from '#validators/link_feature'
import type { HttpContext } from '@adonisjs/core/http'

export default class AdminFeaturedLinkPagesController {
  /**
   * @index
   * @operationId listFeaturedLinkPages
   * @tag LINK PAGES_ADMIN
   * @summary List the featured link pages (admin)
   * @responseBody 200 - [{"id": 1, "handle": "novabuilds", "displayName": "NovaBuilds", "featuredAt": "2026-12-29T12:00:00.000Z", "indexable": true}]
   */
  async index() {
    return LinkFeatureService.list()
  }

  /**
   * @store
   * @operationId featureLinkPage
   * @tag LINK PAGES_ADMIN
   * @summary Open a page to search engines without the completeness rules (admin)
   * @requestBody {"handle": "novabuilds"}
   * @responseBody 204 - {}
   * @responseBody 404 - {"errors": [{"message": "Page not found", "field": "handle"}]}
   */
  async store({ request, auth, response }: HttpContext) {
    const { handle } = await request.validateUsing(FeatureLinkPageValidator)
    await LinkFeatureService.feature(handle, auth.getUserOrFail())
    return response.noContent()
  }

  /**
   * @destroy
   * @operationId unfeatureLinkPage
   * @tag LINK PAGES_ADMIN
   * @summary Apply the completeness rules to a page again (admin)
   * @paramPath id - The page id - @type(number) @required
   * @responseBody 204 - {}
   * @responseBody 404 - {"errors": [{"message": "Row not found"}]}
   */
  async destroy({ params, response }: HttpContext) {
    await LinkFeatureService.unfeature(await LinkPage.findOrFail(params.id))
    return response.noContent()
  }
}
