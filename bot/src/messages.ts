import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  escapeMarkdown,
  MediaGalleryBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js'
import type { RankedServer, Server, ServerDetails, ServerSummary, TopSort } from './api.js'
import { bannerUrl, type Banner } from './banners.js'
import type { Config } from './config.js'
import { t, type Language, type MessageKey } from './i18n/index.js'

const ONLINE_COLOR = 0x22c55e
const OFFLINE_COLOR = 0x6b7280
const BRAND_COLOR = 0x0099ff
const STALE_AFTER_MS = 30 * 60_000
const DEFAULT_PORTS = { java: 25565, bedrock: 19132 }
const EDITIONS = { java: 'Java', bedrock: 'Bedrock' }
const MEDALS = ['🥇', '🥈', '🥉']

const TOP_TITLES: Record<TopSort, MessageKey> = {
  players: 'topPlayers',
  trending: 'topTrending',
  peak: 'topPeak',
  newest: 'topNewest',
  votes: 'topVotes',
}

const address = (server: ServerSummary) =>
  server.port === DEFAULT_PORTS[server.type] ? server.address : `${server.address}:${server.port}`

const formatNumber = (language: Language, value: number) => value.toLocaleString(language)

const formatGrowth = (growth: number) => `${growth > 0 ? '+' : ''}${Math.round(growth * 100)} %`

const escapeLinkLabel = (text: string) => text.replace(/[\\`*_~|>[\]()]/g, '\\$&')

const serverUrl = (config: Config, id: number) => `${config.websiteUrl}/servers/${id}`

const serverLink = (config: Config, server: ServerSummary) =>
  `[${escapeLinkLabel(server.name)}](${serverUrl(config, server.id)})`

export function isOnline(lastStatsAt: string | null, now = Date.now()) {
  return lastStatsAt !== null && now - new Date(lastStatsAt).getTime() < STALE_AFTER_MS
}

const text = (content: string) => new TextDisplayBuilder().setContent(content)

const linkButton = (label: string, url: string) =>
  new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(label).setURL(url)

function card(config: Config, color: number, banner: Banner | null) {
  const container = new ContainerBuilder().setAccentColor(color)
  const url = banner && bannerUrl(config.websiteUrl, banner)
  if (url) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems((item) => item.setURL(url))
    )
  }
  return container
}

function addWithIcon(container: ContainerBuilder, config: Config, server: Server, content: string) {
  if (!server.imageUrl) return container.addTextDisplayComponents(text(content))
  return container.addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(text(content))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(`${config.assetsUrl}${server.imageUrl}.png`))
  )
}

const message = (container: ContainerBuilder) => ({
  flags: MessageFlags.IsComponentsV2 as const,
  components: [container],
})

export const noticeMessage = (content: string) =>
  message(new ContainerBuilder().setAccentColor(OFFLINE_COLOR).addTextDisplayComponents(text(content)))

export function serverMessage(
  config: Config,
  language: Language,
  { server, growthStat }: ServerDetails,
  monthlyVotes: number
) {
  const online = isOnline(server.lastStatsAt)
  const status = online ? `🟢 ${t(language, 'online')}` : `⚫ ${t(language, 'offline')}`
  const edition = [EDITIONS[server.type], server.version && escapeMarkdown(server.version)]
    .filter(Boolean)
    .join(' ')
  const container = card(config, online ? ONLINE_COLOR : OFFLINE_COLOR, 'server')
  addWithIcon(container, config, server, `## ${serverLink(config, server)}\n${status} · ${edition}`)
  container.addSeparatorComponents(new SeparatorBuilder())

  if (online && server.lastPlayerCount !== null) {
    container.addTextDisplayComponents(
      text(
        `${t(language, 'players')}\n# ${formatNumber(language, server.lastPlayerCount)} / ${formatNumber(language, server.lastMaxCount ?? 0)}`
      )
    )
  }

  const stats = [`**${t(language, 'monthlyVotes')}** ${formatNumber(language, monthlyVotes)}`]
  if (server.peakPlayerCount !== null) {
    stats.push(`**${t(language, 'peak')}** ${formatNumber(language, server.peakPlayerCount)}`)
  }
  if (growthStat?.weeklyGrowth != null) {
    stats.push(`**${t(language, 'weekly')}** ${formatGrowth(growthStat.weeklyGrowth)}`)
  }

  container
    .addTextDisplayComponents(
      text(stats.join('\n')),
      text(`${t(language, 'address')}\n\`\`\`\n${address(server)}\n\`\`\``)
    )
    .addSeparatorComponents(new SeparatorBuilder())
    .addActionRowComponents(voteRow(config, language, server.id))
    .addTextDisplayComponents(
      text(`-# Minecraft Stats · ${t(language, 'updated')} <t:${Math.floor(Date.now() / 1000)}:R>`)
    )

  return message(container)
}

function voteRow(config: Config, language: Language, serverId: number) {
  const url = serverUrl(config, serverId)
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    linkButton(t(language, 'vote'), url),
    linkButton(t(language, 'page'), url)
  )
}

export function voteMessage(config: Config, language: Language, server: Server) {
  const container = card(config, BRAND_COLOR, 'vote')
  addWithIcon(
    container,
    config,
    server,
    `## ${serverLink(config, server)}\n${t(language, 'votePrompt', { name: escapeMarkdown(server.name) })}`
  )
  return message(container.addActionRowComponents(voteRow(config, language, server.id)))
}

const TOP_VALUES: Record<TopSort, (row: RankedServer, language: Language) => string> = {
  players: ({ server }, language) =>
    isOnline(server.lastStatsAt) ? formatNumber(language, server.lastPlayerCount ?? 0) : '—',
  trending: ({ growthStat }) => formatGrowth(growthStat?.weeklyGrowth ?? 0),
  peak: ({ server }, language) => formatNumber(language, server.peakPlayerCount ?? 0),
  newest: ({ server }) => `\`${address(server)}\``,
  votes: ({ monthlyVoteCount }, language) => formatNumber(language, monthlyVoteCount),
}

export function topMessage(
  config: Config,
  language: Language,
  sort: TopSort,
  rows: RankedServer[]
) {
  const container = card(config, BRAND_COLOR, 'rankings')
    .addTextDisplayComponents(text(`## ${t(language, TOP_TITLES[sort])}`))
    .addSeparatorComponents(new SeparatorBuilder())

  rows.slice(0, MEDALS.length).forEach((row, index) => {
    addWithIcon(
      container,
      config,
      row.server,
      `### ${MEDALS[index]} ${serverLink(config, row.server)}\n${TOP_VALUES[sort](row, language)}`
    )
  })

  const others = rows.slice(MEDALS.length).map((row, index) => {
    return `**${index + MEDALS.length + 1}.** ${serverLink(config, row.server)} · ${TOP_VALUES[sort](row, language)}`
  })
  if (others.length > 0) container.addTextDisplayComponents(text(others.join('\n')))
  if (rows.length === 0) container.addTextDisplayComponents(text(t(language, 'empty')))

  return message(
    container
      .addSeparatorComponents(new SeparatorBuilder())
      .addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          linkButton(t(language, 'fullRanking'), config.websiteUrl)
        )
      )
  )
}
