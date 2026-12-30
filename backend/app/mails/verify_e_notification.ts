import type User from '#models/user'
import CardMail from './card_mail.js'

export default class VerifyENotification extends CardMail {
  subject: string

  constructor(
    public user: User,
    public jwtToken: string,
    public locale: string = 'en'
  ) {
    super(locale)
    this.subject = this.t.t('emails.verifyEmail.subject')
  }

  prepare() {
    const tr = (name: string) =>
      this.t.t(`emails.verifyEmail.${name}`, { username: this.user.username })

    this.card('emails/verify_email_html', this.user.email, {
      icon: 'mail',
      title: tr('title'),
      greeting: tr('greeting'),
      intro: tr('intro'),
      cta: tr('cta'),
      url: this.link(`/verify-email/${this.jwtToken}`),
      hint: tr('ignore'),
      footer: tr('footerReason'),
    })
  }
}
