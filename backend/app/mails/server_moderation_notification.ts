import type Server from '#models/server'
import type User from '#models/user'
import { BaseMail } from '@adonisjs/mail'
import i18nManager from '@adonisjs/i18n/services/main'
import type { ModerationVerdict } from '../constants/server_moderation.js'

export default class ServerModerationNotification extends BaseMail {
  from = 'no-reply@minecraft-stats.fr'
  subject: string

  private readonly t: ReturnType<typeof i18nManager.locale>

  constructor(
    public owner: User,
    public server: Server,
    public verdict: ModerationVerdict,
    public locale: string = 'en'
  ) {
    super()
    this.t = i18nManager.locale(i18nManager.getSupportedLocaleFor(locale) ?? 'en')
    this.subject = this.t.t(`emails.serverModeration.${verdict}.subject`, {
      server: server.name,
    })
  }

  prepare() {
    const key = `emails.serverModeration.${this.verdict}`
    const linkPath = this.verdict === 'approved' ? `/servers/${this.server.id}` : '/contact'

    this.message.to(this.owner.email)
    this.message.htmlView('emails/server_moderation_html', {
      link_url: `${process.env.WEBSITE_URL}/${this.t.locale}${linkPath}`,
      title: this.t.t(`${key}.title`),
      greeting: this.t.t('emails.serverModeration.greeting', { username: this.owner.username }),
      intro: this.t.t(`${key}.intro`, { server: this.server.name }),
      cta: this.t.t(`${key}.cta`),
      footerReason: this.t.t('emails.serverModeration.footerReason'),
      copyright: this.t.t('emails.serverModeration.copyright'),
    })
  }
}
