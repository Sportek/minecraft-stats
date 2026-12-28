import LinkPageException from '#exceptions/link_page_exception'
import LinkUrlApproval from '#models/link_url_approval'
import type User from '#models/user'
import { checkLinkUrl } from '#utils/link_url'

/** Addresses an admin vouches for: neither Web Risk nor the shortener list applies to them. */
export default class LinkApprovalService {
  static async approvedUrls(): Promise<Set<string>> {
    const approvals = await LinkUrlApproval.query().select('url')
    return new Set(approvals.map((approval) => approval.url))
  }

  static async list() {
    const approvals = await LinkUrlApproval.query()
      .preload('approver')
      .orderBy('created_at', 'desc')
    return approvals.map((approval) => ({
      id: approval.id,
      url: approval.url,
      approvedBy: approval.approver?.username ?? null,
      createdAt: approval.createdAt,
    }))
  }

  static async approve(raw: string, admin: User): Promise<void> {
    const typed = URL.parse(raw.trim())?.href
    const check = checkLinkUrl(raw, [], new Set(typed ? [typed] : []))
    if (!check.ok) throw new LinkPageException(422, `url.${check.problem}`, 'url')
    await LinkUrlApproval.firstOrCreate({ url: check.url }, { approvedBy: admin.id })
  }
}
