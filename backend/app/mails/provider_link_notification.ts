import type User from '#models/user'
import CardMail from './card_mail.js'

export default class ProviderLinkNotification extends CardMail {
  subject: string

  constructor(
    public user: User,
    public provider: 'google' | 'discord',
    public linkToken: string,
    public locale: string = 'en'
  ) {
    super(locale)
    this.subject = this.t.t('emails.providerLink.subject', { provider: this.providerName })
  }

  private get providerName() {
    return this.provider === 'google' ? 'Google' : 'Discord'
  }

  prepare() {
    const tr = (name: string) =>
      this.t.t(`emails.providerLink.${name}`, {
        provider: this.providerName,
        username: this.user.username,
      })

    this.card('emails/provider_link_html', this.user.email, {
      icon: 'key',
      title: tr('title'),
      greeting: tr('greeting'),
      intro: tr('intro'),
      cta: tr('cta'),
      url: this.link(`/link-provider/${this.linkToken}`),
      hint: tr('hint'),
      footer: tr('footerReason'),
    })
  }
}
