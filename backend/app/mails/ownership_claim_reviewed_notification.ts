import type Server from '#models/server'
import type User from '#models/user'
import { displayAddress, serverIconUrl } from '#utils/server_presentation'
import CardMail from './card_mail.js'

export type ClaimDecision = 'approved' | 'rejected'

export default class OwnershipClaimReviewedNotification extends CardMail {
  subject: string

  private readonly key: string

  constructor(
    public user: User,
    public server: Server,
    public decision: ClaimDecision,
    public note: string | null,
    public locale: string = 'en'
  ) {
    super(locale)
    this.key = decision === 'approved' ? 'emails.ownershipApproved' : 'emails.ownershipRejected'
    this.subject = this.t.t(`${this.key}.subject`, { server: server.name })
  }

  prepare() {
    const approved = this.decision === 'approved'
    const tr = (name: string) => this.t.t(`${this.key}.${name}`, { username: this.user.username })

    this.card('emails/ownership_claim_html', this.user.email, {
      icon: approved ? 'moderation' : 'flag',
      title: tr('title'),
      greeting: tr('greeting'),
      intro: tr('intro'),
      server: {
        name: this.server.name,
        address: displayAddress(this.server),
        icon: serverIconUrl(this.server),
      },
      note: this.note,
      noteLabel: tr('noteLabel'),
      cta: tr('cta'),
      button: approved ? 'brand' : 'stone',
      url: this.localizedLink(`/servers/${this.server.id}${approved ? '/edit' : ''}`),
      footer: tr('footerReason'),
    })
  }
}
