import { t, type Language, type MessageKey } from '../i18n/index.js'
import type { AlertEvent } from '../models/alert.js'
import type { Server } from '../models/server.js'
import { addWithIcon, card, cardMessage, imageCard, serverButtons } from './card.js'
import { formatNumber, serverLink } from './format.js'
import type { SiteLinks } from './links.js'

const MESSAGE_KEYS: Record<AlertEvent, MessageKey> = {
  offline: 'alertOffline',
  online: 'alertOnline',
  record: 'alertRecord',
}

function textCard(links: SiteLinks, language: Language, server: Server, event: AlertEvent) {
  const content = t(language, MESSAGE_KEYS[event], {
    name: serverLink(links, server),
    count: formatNumber(language, server.peakPlayerCount ?? 0),
  })
  const container = card()
  addWithIcon(container, links, server, content)
  return container
}

export function alertView(
  links: SiteLinks,
  language: Language,
  server: Server,
  event: AlertEvent,
  image?: Buffer | null
) {
  const container = image ? imageCard(image) : textCard(links, language, server, event)
  return cardMessage(
    container.addActionRowComponents(serverButtons(links, language, server.id)),
    image
  )
}
