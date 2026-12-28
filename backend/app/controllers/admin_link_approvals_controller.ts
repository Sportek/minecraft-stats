import LinkUrlApproval from '#models/link_url_approval'
import LinkApprovalService from '#services/link_approval_service'
import { CreateLinkApprovalValidator } from '#validators/link_approval'
import type { HttpContext } from '@adonisjs/core/http'

export default class AdminLinkApprovalsController {
  /**
   * @index
   * @operationId listLinkApprovals
   * @tag LINK PAGES_ADMIN
   * @summary List the addresses approved despite the link checks (admin)
   * @responseBody 200 - [{"id": 1, "url": "https://shop.example.com/", "approvedBy": "admin", "createdAt": "2026-12-28T12:00:00.000Z"}]
   */
  async index() {
    return LinkApprovalService.list()
  }

  /**
   * @store
   * @operationId approveLinkUrl
   * @tag LINK PAGES_ADMIN
   * @summary Approve an address refused by Web Risk or the shortener list (admin)
   * @requestBody {"url": "https://shop.example.com/"}
   * @responseBody 204 - {}
   * @responseBody 422 - {"errors": [{"message": "Only https links are allowed", "field": "url"}]}
   */
  async store({ request, auth, response }: HttpContext) {
    const { url } = await request.validateUsing(CreateLinkApprovalValidator)
    await LinkApprovalService.approve(url, auth.getUserOrFail())
    return response.noContent()
  }

  /**
   * @destroy
   * @operationId revokeLinkApproval
   * @tag LINK PAGES_ADMIN
   * @summary Apply the link checks to an approved address again (admin)
   * @paramPath id - The approval id - @type(number) @required
   * @responseBody 204 - {}
   * @responseBody 404 - {"errors": [{"message": "Row not found"}]}
   */
  async destroy({ params, response }: HttpContext) {
    const approval = await LinkUrlApproval.findOrFail(params.id)
    await approval.delete()
    return response.noContent()
  }
}
