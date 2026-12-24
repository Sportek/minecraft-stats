import type { Language } from '../i18n/index.js'
import type { ServerSummary } from '../models/server.js'
import type { SiteLinks } from './links.js'

export const formatNumber = (language: Language, value: number) => value.toLocaleString(language)

export const formatGrowth = (growth: number) =>
  `${growth > 0 ? '+' : ''}${Math.round(growth * 100)} %`

const escapeLinkLabel = (text: string) => text.replace(/[\\`*_~|>[\]()]/g, '\\$&')

export const serverUrl = (links: SiteLinks, id: number) => `${links.websiteUrl}/servers/${id}`

export const serverLink = (links: SiteLinks, server: ServerSummary) =>
  `[${escapeLinkLabel(server.name)}](${serverUrl(links, server.id)})`
