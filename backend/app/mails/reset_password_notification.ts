import type User from '#models/user'
import CardMail from './card_mail.js'

export default class ResetPasswordNotification extends CardMail {
  subject: string

  constructor(
    public user: User,
    public resetToken: string,
    public locale: string = 'en'
  ) {
    super(locale)
    this.subject = this.t.t('emails.resetPassword.subject')
  }

  prepare() {
    const tr = (name: string) =>
      this.t.t(`emails.resetPassword.${name}`, { username: this.user.username })

    this.card('emails/reset_password_html', this.user.email, {
      icon: 'key',
      title: tr('title'),
      greeting: tr('greeting'),
      intro: tr('intro'),
      cta: tr('cta'),
      url: this.link(`/reset-password/${this.resetToken}`),
      hint: tr('hint'),
      footer: tr('footerReason'),
    })
  }
}
