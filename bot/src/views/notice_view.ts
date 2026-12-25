import { card, cardMessage, text } from './card.js'
import type { SiteLinks } from './links.js'

export const noticeView = (links: SiteLinks, content: string) =>
  cardMessage(card(links).addTextDisplayComponents(text(content)))
