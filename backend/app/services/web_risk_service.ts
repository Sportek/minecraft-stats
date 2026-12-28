import env from '#start/env'
import logger from '@adonisjs/core/services/logger'
import redis from '@adonisjs/redis/services/main'
import { createHash } from 'node:crypto'
import pLimit from 'p-limit'

const SEARCH_URL = 'https://webrisk.googleapis.com/v1/uris:search'
const THREAT_TYPES = ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE']
const CONCURRENCY = 10
const TIMEOUT_MS = 5000
const CACHE_SECONDS = 7 * 24 * 60 * 60

const cacheKey = (url: string) =>
  `mcstats:webrisk:${createHash('sha256').update(url).digest('hex')}`

function shuffle<T>(items: T[]): T[] {
  return items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item)
}

export default class WebRiskService {
  /**
   * The addresses Google knows as dangerous. None when no API key is configured.
   * Verdicts are reused for a week; `maxCalls` leaves the rest for a later run.
   */
  static async unsafeAmong(urls: string[], maxCalls = Infinity): Promise<Set<string>> {
    const key = env.get('WEB_RISK_API_KEY')
    const candidates = [...new Set(urls)].filter((url) => url.startsWith('https:'))
    if (!key || candidates.length === 0) return new Set()

    const limit = pLimit(CONCURRENCY)
    const known = await Promise.all(
      candidates.map((url) => limit(async () => ({ url, verdict: await this.cached(url) })))
    )
    // Shuffled so that, past the cap, the same addresses are not always the ones left out.
    const stale = shuffle(known.filter((entry) => entry.verdict === null)).slice(0, maxCalls)
    const checked = await Promise.all(
      stale.map(({ url }) => limit(async () => ({ url, verdict: await this.check(url, key) })))
    )

    return new Set(
      [...known, ...checked].filter((entry) => entry.verdict === true).map((entry) => entry.url)
    )
  }

  private static async cached(url: string): Promise<boolean | null> {
    try {
      const value = await redis.get(cacheKey(url))
      return value === null ? null : value === '1'
    } catch (error) {
      logger.warn({ err: (error as Error).message }, 'WEB RISK: cache unavailable')
      return null
    }
  }

  private static async check(url: string, key: string): Promise<boolean | null> {
    const unsafe = await this.isThreat(url, key)
    if (unsafe !== null) {
      await redis
        .set(cacheKey(url), unsafe ? '1' : '0', 'EX', CACHE_SECONDS)
        .catch((error) => logger.warn({ err: error.message }, 'WEB RISK: cache unavailable'))
    }
    return unsafe
  }

  // Fails open: an outage at Google must not stop creators from saving their page.
  private static async isThreat(url: string, key: string): Promise<boolean | null> {
    const query = new URLSearchParams({ uri: url, key })
    for (const type of THREAT_TYPES) query.append('threatTypes', type)
    try {
      const response = await fetch(`${SEARCH_URL}?${query}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!response.ok) {
        logger.warn({ status: response.status }, 'WEB RISK: check refused')
        return null
      }
      const body = (await response.json()) as { threat?: unknown }
      return body.threat !== undefined
    } catch (error) {
      logger.warn({ err: (error as Error).message }, 'WEB RISK: check failed')
      return null
    }
  }
}
