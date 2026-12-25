import { ActionRowBuilder, escapeMarkdown, type ButtonBuilder } from 'discord.js'
import { t, type Language } from '../i18n/index.js'
import type { Account } from '../models/server.js'
import { card, cardMessage, linkButton, text } from './card.js'
import { formatNumber, serverUrl } from './format.js'
import type { SiteLinks } from './links.js'

function summary(links: SiteLinks, language: Language, account: Account) {
  const servers = account.servers.map(({ id, name, verified }) => {
    const badge = verified ? ` · ✅ ${t(language, 'verified')}` : ''
    return `- [${escapeMarkdown(name)}](${serverUrl(links, id)})${badge}`
  })

  return [
    `### ${escapeMarkdown(account.username)}`,
    `${t(language, 'monthlyVotes')}: **${formatNumber(language, account.monthlyVotes)}**`,
    servers.join('\n') || t(language, 'noOwnedServer'),
  ].join('\n')
}

export function accountView(links: SiteLinks, language: Language, account: Account | null) {
  const content = account ? summary(links, language, account) : t(language, 'notLinked')
  const settings = linkButton(t(language, 'accountSettings'), `${links.websiteUrl}/account/settings`)

  return cardMessage(
    card()
      .addTextDisplayComponents(text(content))
      .addActionRowComponents(new ActionRowBuilder<ButtonBuilder>().addComponents(settings))
  )
}
