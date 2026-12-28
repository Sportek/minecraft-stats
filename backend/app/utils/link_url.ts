import { isIP } from 'node:net'
import { LINK_SHORTENERS } from '../constants/link_page.js'

export type LinkUrlProblem = 'invalid' | 'protocol' | 'host' | 'shortener' | 'platform'

export type LinkUrlCheck = { ok: true; url: string } | { ok: false; problem: LinkUrlProblem }

export const MAX_LINK_URL_LENGTH = 2048

const MAILTO_ADDRESS = /^[^\s@?]+@[^\s@?]+\.[a-z]{2,}$/i

function matchesDomain(host: string, domains: readonly string[]): boolean {
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`))
}

function isPublicHostName(host: string): boolean {
  if (host.startsWith('[') || isIP(host)) return false
  return host.includes('.') && !/\.(local|localhost|internal)$/.test(host)
}

/** `platformDomains` restricts the link to a platform; empty accepts any public domain. */
export function checkLinkUrl(
  raw: string,
  platformDomains: readonly string[] = [],
  approvedUrls: ReadonlySet<string> = new Set()
): LinkUrlCheck {
  const url = URL.parse(raw.trim())
  // Percent-encoding can make the stored address longer than the one typed.
  if (!url || url.href.length > MAX_LINK_URL_LENGTH) return { ok: false, problem: 'invalid' }

  if (url.protocol === 'mailto:') {
    if (platformDomains.length > 0) return { ok: false, problem: 'platform' }
    if (!MAILTO_ADDRESS.test(url.pathname)) return { ok: false, problem: 'invalid' }
    return { ok: true, url: url.href }
  }

  if (url.protocol !== 'https:') return { ok: false, problem: 'protocol' }

  const host = url.hostname.replace(/\.$/, '')
  if (url.username || url.password || !isPublicHostName(host)) {
    return { ok: false, problem: 'host' }
  }
  if (matchesDomain(host, LINK_SHORTENERS) && !approvedUrls.has(url.href)) {
    return { ok: false, problem: 'shortener' }
  }
  if (platformDomains.length > 0 && !matchesDomain(host, platformDomains)) {
    return { ok: false, problem: 'platform' }
  }
  return { ok: true, url: url.href }
}
