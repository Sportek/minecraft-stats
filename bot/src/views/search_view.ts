import { t, type Language } from '../i18n/index.js'
import { isOnline, type RankedServer } from '../models/server.js'
import { card, cardMessage, text } from './card.js'
import { formatNumber, serverLink } from './format.js'
import type { SiteLinks } from './links.js'

export function searchView(links: SiteLinks, language: Language, rows: RankedServer[]) {
  const lines = rows.map(({ server }, index) => {
    const players = isOnline(server.lastStatsAt)
      ? formatNumber(language, server.lastPlayerCount ?? 0)
      : t(language, 'offline')
    return `**${index + 1}.** ${serverLink(links, server)} · ${players}`
  })
  const content = lines.join('\n') || t(language, 'noResults')

  return cardMessage(card().addTextDisplayComponents(text(content)))
}
