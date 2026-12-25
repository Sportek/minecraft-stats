import { t, type Language } from '../i18n/index.js'
import type { Server } from '../models/server.js'
import { card, cardMessage, imageCard, serverButtons, text } from './card.js'
import { serverLink } from './format.js'
import type { SiteLinks } from './links.js'

export function graphView(
  links: SiteLinks,
  language: Language,
  server: Server,
  image: Buffer | null
) {
  const container = image
    ? imageCard(image)
    : card().addTextDisplayComponents(
        text(t(language, 'graphUnavailable', { name: serverLink(links, server) }))
      )
  return cardMessage(
    container.addActionRowComponents(serverButtons(links, language, server.id)),
    image
  )
}
