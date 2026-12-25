import { ActionRowBuilder, type ButtonBuilder } from 'discord.js'
import { t, type Language } from '../i18n/index.js'
import { isOnline, type ServerOverview } from '../models/server.js'
import { card, cardMessage, imageCard, linkButton, text } from './card.js'
import { formatNumber, serverLink, serverUrl } from './format.js'
import type { SiteLinks } from './links.js'

function summary(links: SiteLinks, language: Language, overview: ServerOverview) {
  const { server, monthlyVotes } = overview
  const players = isOnline(server.lastStatsAt)
    ? formatNumber(language, server.lastPlayerCount ?? 0)
    : t(language, 'offline')

  return [
    `### ${serverLink(links, server)}`,
    `${t(language, 'players')}: **${players}**`,
    `${t(language, 'peak')}: **${formatNumber(language, server.peakPlayerCount ?? 0)}**`,
    `${t(language, 'monthlyVotes')}: **${formatNumber(language, monthlyVotes)}**`,
  ].join('\n')
}

function textCard(links: SiteLinks, language: Language, overviews: ServerOverview[]) {
  const container = card(links, 'server')
  for (const overview of overviews) {
    container.addTextDisplayComponents(text(summary(links, language, overview)))
  }
  return container
}

export function compareView(
  links: SiteLinks,
  language: Language,
  overviews: ServerOverview[],
  image?: Buffer | null
) {
  const container = image ? imageCard(image) : textCard(links, language, overviews)
  const buttons = overviews.map(({ server }) =>
    linkButton(server.name.slice(0, 80), serverUrl(links, server.id))
  )
  return cardMessage(
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(buttons)
    ),
    image
  )
}
