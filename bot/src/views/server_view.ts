import { escapeMarkdown, SeparatorBuilder } from 'discord.js'
import { t, type Language } from '../i18n/index.js'
import { connectionAddress, isOnline, type ServerOverview } from '../models/server.js'
import { addWithIcon, card, cardMessage, imageCard, serverButtons, text } from './card.js'
import { formatGrowth, formatNumber, serverLink } from './format.js'
import type { SiteLinks } from './links.js'

const EDITIONS = { java: 'Java', bedrock: 'Bedrock' }

function statLines(language: Language, { server, growthStat, monthlyVotes }: ServerOverview) {
  const lines: [string, string][] = []
  if (isOnline(server.lastStatsAt) && server.lastPlayerCount !== null) {
    const maximum = formatNumber(language, server.lastMaxCount ?? 0)
    lines.push([
      t(language, 'players'),
      `${formatNumber(language, server.lastPlayerCount)} / ${maximum}`,
    ])
  }
  if (server.peakPlayerCount !== null) {
    lines.push([t(language, 'peak'), formatNumber(language, server.peakPlayerCount)])
  }
  if (growthStat?.weeklyGrowth != null) {
    lines.push([t(language, 'weekly'), formatGrowth(growthStat.weeklyGrowth)])
  }
  lines.push([t(language, 'monthlyVotes'), formatNumber(language, monthlyVotes)])
  return lines.map(([label, value]) => `${label}: **${value}**`).join('\n')
}

function textCard(links: SiteLinks, language: Language, overview: ServerOverview) {
  const { server } = overview
  const status = t(language, isOnline(server.lastStatsAt) ? 'online' : 'offline')
  const edition = [EDITIONS[server.type], server.version && escapeMarkdown(server.version)]
    .filter(Boolean)
    .join(' ')

  const container = card(links, 'server')
  addWithIcon(
    container,
    links,
    server,
    `### ${serverLink(links, server)}\n${status} · ${edition}`
  )
  return container
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(text(statLines(language, overview)))
}

export function serverView(
  links: SiteLinks,
  language: Language,
  overview: ServerOverview,
  image?: Buffer | null
) {
  const { server } = overview
  const updatedAt = Math.floor(Date.now() / 1000)

  const container = image ? imageCard(image) : textCard(links, language, overview)
  container
    .addTextDisplayComponents(text(`\`\`\`\n${connectionAddress(server)}\n\`\`\``))
    .addSeparatorComponents(new SeparatorBuilder())
    .addActionRowComponents(serverButtons(links, language, server.id))
    .addTextDisplayComponents(text(`-# ${t(language, 'updated')} <t:${updatedAt}:R>`))

  return cardMessage(container, image)
}
