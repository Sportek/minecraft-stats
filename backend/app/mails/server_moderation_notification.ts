import type Server from '#models/server'
import type User from '#models/user'
import { displayAddress, serverIconUrl } from '#utils/server_presentation'
import type { ModerationVerdict } from '../constants/server_moderation.js'
import CardMail from './card_mail.js'

export default class ServerModerationNotification extends CardMail {
  subject: string

  constructor(
    public owner: User,
    public server: Server,
    public verdict: ModerationVerdict,
    public locale: string = 'en'
  ) {
    super(locale)
    this.subject = this.t.t(`emails.serverModeration.${verdict}.subject`, { server: server.name })
  }

  prepare() {
    const approved = this.verdict === 'approved'
    const tr = (name: string) => this.t.t(`emails.serverModeration.${this.verdict}.${name}`)

    this.card('emails/server_moderation_html', this.owner.email, {
      icon: approved ? 'verified' : 'flag',
      title: tr('title'),
      greeting: this.t.t('emails.serverModeration.greeting', { username: this.owner.username }),
      intro: tr('intro'),
      server: {
        name: this.server.name,
        address: displayAddress(this.server),
        icon: serverIconUrl(this.server),
      },
      cta: tr('cta'),
      button: approved ? 'green' : 'stone',
      url: this.localizedLink(approved ? `/servers/${this.server.id}` : '/contact'),
      footer: this.t.t('emails.serverModeration.footerReason'),
    })
  }
}
