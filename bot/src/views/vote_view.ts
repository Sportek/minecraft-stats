import { escapeMarkdown } from 'discord.js'
import { t, type Language } from '../i18n/index.js'
import type { Server } from '../models/server.js'
import { addWithIcon, card, cardMessage, imageCard, serverButtons } from './card.js'
import { serverLink } from './format.js'
import type { SiteLinks } from './links.js'

function textCard(links: SiteLinks, language: Language, server: Server) {
  const prompt = t(language, 'votePrompt', { name: escapeMarkdown(server.name) })
  const container = card(links, 'vote')
  addWithIcon(container, links, server, `### ${serverLink(links, server)}\n${prompt}`)
  return container
}

export function voteView(
  links: SiteLinks,
  language: Language,
  server: Server,
  image?: Buffer | null
) {
  const container = image ? imageCard(image) : textCard(links, language, server)
  return cardMessage(
    container.addActionRowComponents(serverButtons(links, language, server.id)),
    image
  )
}
