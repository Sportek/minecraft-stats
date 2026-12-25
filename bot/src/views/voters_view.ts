import { escapeMarkdown, SeparatorBuilder } from 'discord.js'
import { t, type Language } from '../i18n/index.js'
import type { Server, Voter } from '../models/server.js'
import { card, cardMessage, imageCard, serverButtons, text } from './card.js'
import { formatNumber, serverLink } from './format.js'
import type { SiteLinks } from './links.js'

const MEDALS = ['🥇', '🥈', '🥉']

function textCard(links: SiteLinks, language: Language, server: Server, voters: Voter[]) {
  const lines = voters.map(
    ({ username, votes }, index) =>
      `${MEDALS[index] ?? `**${index + 1}.**`} ${escapeMarkdown(username)} · ${formatNumber(language, votes)}`
  )

  return card(links, 'vote')
    .addTextDisplayComponents(
      text(`### ${t(language, 'topVoters', { name: serverLink(links, server) })}`)
    )
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(text(lines.join('\n') || t(language, 'noVoters')))
}

export function votersView(
  links: SiteLinks,
  language: Language,
  server: Server,
  voters: Voter[],
  image?: Buffer | null
) {
  const container = image ? imageCard(image) : textCard(links, language, server, voters)
  return cardMessage(
    container.addActionRowComponents(serverButtons(links, language, server.id)),
    image
  )
}
