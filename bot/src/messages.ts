import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js'
import type { RankedServer, ServerDetails, ServerSummary, TopSort } from './api.js'
import type { Config } from './config.js'
import { t, type Language, type MessageKey } from './i18n/index.js'

const ONLINE_COLOR = 0x22c55e
const OFFLINE_COLOR = 0x6b7280
const BRAND_COLOR = 0x3b82f6
const STALE_AFTER_MS = 30 * 60_000
const DEFAULT_PORTS = { java: 25565, bedrock: 19132 }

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

export function isOnline(lastStatsAt: string | null, now = Date.now()) {
  return lastStatsAt !== null && now - new Date(lastStatsAt).getTime() < STALE_AFTER_MS
}

export function linkRow(config: Config, language: Language, serverId: number) {
  const url = serverUrl(config, serverId)
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(t(language, 'vote')).setURL(url),
    new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(t(language, 'page')).setURL(url)
  )
}

export function serverMessage(
  config: Config,
  language: Language,
  { server, growthStat }: ServerDetails,
  monthlyVotes: number
) {
  const online = isOnline(server.lastStatsAt)
  const players =
    online && server.lastPlayerCount !== null
      ? `**${formatNumber(language, server.lastPlayerCount)}** / ${formatNumber(language, server.lastMaxCount ?? 0)}`
      : t(language, 'offline')

  const fields = [
    { name: t(language, 'players'), value: players, inline: true },
    { name: t(language, 'monthlyVotes'), value: formatNumber(language, monthlyVotes), inline: true },
    { name: t(language, 'address'), value: `\`${address(server)}\``, inline: false },
  ]
  if (server.peakPlayerCount !== null) {
    fields.push({
      name: t(language, 'peak'),
      value: formatNumber(language, server.peakPlayerCount),
      inline: true,
    })
  }
  if (growthStat?.weeklyGrowth != null) {
    fields.push({
      name: t(language, 'weekly'),
      value: formatGrowth(growthStat.weeklyGrowth),
      inline: true,
    })
  }

  const embed = new EmbedBuilder()
    .setColor(online ? ONLINE_COLOR : OFFLINE_COLOR)
    .setTitle(server.name.slice(0, 256))
    .setURL(serverUrl(config, server.id))
    .addFields(fields)
    .setFooter({ text: `Minecraft Stats · ${t(language, 'updated')}` })
    .setTimestamp()
  if (server.imageUrl) embed.setThumbnail(`${config.assetsUrl}${server.imageUrl}.png`)

  return { embeds: [embed], components: [linkRow(config, language, server.id)] }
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
  const lines = rows.map((row, index) => {
    return `**${index + 1}.** [${escapeLinkLabel(row.server.name)}](${serverUrl(config, row.server.id)}) · ${TOP_VALUES[sort](row, language)}`
  })
  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setTitle(t(language, TOP_TITLES[sort]))
    .setDescription(lines.join('\n') || t(language, 'empty'))
    .setFooter({ text: 'Minecraft Stats' })

  return { embeds: [embed] }
}
