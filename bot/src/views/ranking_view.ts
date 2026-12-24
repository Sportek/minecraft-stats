import { ActionRowBuilder, SeparatorBuilder, type ButtonBuilder } from 'discord.js'
import { t, type Language, type MessageKey } from '../i18n/index.js'
import { connectionAddress, isOnline, type RankedServer, type TopSort } from '../models/server.js'
import { addWithIcon, card, cardMessage, linkButton, text } from './card.js'
import { formatGrowth, formatNumber, serverLink } from './format.js'
import type { SiteLinks } from './links.js'

const PODIUM_SIZE = 3

const TITLES: Record<TopSort, MessageKey> = {
  players: 'topPlayers',
  trending: 'topTrending',
  peak: 'topPeak',
  newest: 'topNewest',
  votes: 'topVotes',
}

const VALUES: Record<TopSort, (row: RankedServer, language: Language) => string> = {
  players: ({ server }, language) =>
    isOnline(server.lastStatsAt) ? formatNumber(language, server.lastPlayerCount ?? 0) : '—',
  trending: ({ growthStat }) => formatGrowth(growthStat?.weeklyGrowth ?? 0),
  peak: ({ server }, language) => formatNumber(language, server.peakPlayerCount ?? 0),
  newest: ({ server }) => `\`${connectionAddress(server)}\``,
  votes: ({ monthlyVoteCount }, language) => formatNumber(language, monthlyVoteCount),
}

export function rankingView(
  links: SiteLinks,
  language: Language,
  sort: TopSort,
  rows: RankedServer[]
) {
  const container = card(links, 'rankings')
    .addTextDisplayComponents(text(`### ${t(language, TITLES[sort])}`))
    .addSeparatorComponents(new SeparatorBuilder())
  const line = (row: RankedServer, index: number, separator: string) =>
    `**${index + 1}.** ${serverLink(links, row.server)}${separator}${VALUES[sort](row, language)}`

  rows.slice(0, PODIUM_SIZE).forEach((row, index) => {
    addWithIcon(container, links, row.server, line(row, index, '\n'))
  })
  const others = rows.slice(PODIUM_SIZE).map((row, index) => line(row, index + PODIUM_SIZE, ' · '))
  if (others.length > 0) container.addTextDisplayComponents(text(others.join('\n')))
  if (rows.length === 0) container.addTextDisplayComponents(text(t(language, 'empty')))

  const fullRanking = linkButton(t(language, 'fullRanking'), links.websiteUrl)
  return cardMessage(
    container
      .addSeparatorComponents(new SeparatorBuilder())
      .addActionRowComponents(new ActionRowBuilder<ButtonBuilder>().addComponents(fullRanking))
  )
}
