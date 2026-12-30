import { BaseMail } from '@adonisjs/mail'
import i18nManager from '@adonisjs/i18n/services/main'

const BUTTONS = {
  blue: { face: '#0086e0', highlight: '#66c2ff', shade: '#005c99', text: '#ffffff' },
  green: { face: '#2f8f2c', highlight: '#7cd05f', shade: '#1c5c1d', text: '#ffffff' },
  stone: { face: '#c6cbd3', highlight: '#f1f3f6', shade: '#868d99', text: '#10141c' },
}

export interface Card {
  icon: 'mail' | 'key' | 'verified' | 'flag' | 'moderation'
  title: string
  greeting: string
  intro: string
  cta: string
  url: string
  footer: string
  button?: keyof typeof BUTTONS
  hint?: string
  server?: { name: string; address: string; icon: string | null }
  note?: string | null
  noteLabel?: string
}

/** Every email of the site is the same centred card. */
export default abstract class CardMail extends BaseMail {
  from = 'no-reply@minecraft-stats.fr'

  protected readonly t: ReturnType<typeof i18nManager.locale>

  constructor(locale: string) {
    super()
    this.t = i18nManager.locale(i18nManager.getSupportedLocaleFor(locale) ?? 'en')
  }

  protected link(path: string) {
    return `${process.env.WEBSITE_URL}${path}`
  }

  protected localizedLink(path: string) {
    return this.link(`/${this.t.locale}${path}`)
  }

  protected card(view: string, recipient: string, { button = 'blue', ...card }: Card) {
    this.message.to(recipient)
    this.message.htmlView(view, {
      server: null,
      note: null,
      hint: null,
      ...card,
      button: BUTTONS[button],
      assetsUrl: this.link('/images/email'),
    })
  }
}
