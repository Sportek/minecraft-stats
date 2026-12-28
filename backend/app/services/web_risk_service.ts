import env from '#start/env'
import logger from '@adonisjs/core/services/logger'
import pLimit from 'p-limit'

const SEARCH_URL = 'https://webrisk.googleapis.com/v1/uris:search'
const THREAT_TYPES = ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE']
const CONCURRENCY = 10
const TIMEOUT_MS = 5000

export default class WebRiskService {
  /** The addresses Google knows as dangerous. None when no API key is configured. */
  static async unsafeAmong(urls: string[]): Promise<Set<string>> {
    const key = env.get('WEB_RISK_API_KEY')
    const candidates = [...new Set(urls)].filter((url) => url.startsWith('https:'))
    if (!key || candidates.length === 0) return new Set()

    const limit = pLimit(CONCURRENCY)
    const results = await Promise.all(
      candidates.map((url) => limit(async () => ((await this.isThreat(url, key)) ? url : null)))
    )
    return new Set(results.filter((url) => url !== null))
  }

  // Fails open: an outage at Google must not stop creators from saving their page.
  private static async isThreat(url: string, key: string): Promise<boolean> {
    const query = new URLSearchParams({ uri: url, key })
    for (const type of THREAT_TYPES) query.append('threatTypes', type)
    try {
      const response = await fetch(`${SEARCH_URL}?${query}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!response.ok) {
        logger.warn({ status: response.status }, 'WEB RISK: check refused')
        return false
      }
      const body = (await response.json()) as { threat?: unknown }
      return body.threat !== undefined
    } catch (error) {
      logger.warn({ err: (error as Error).message }, 'WEB RISK: check failed')
      return false
    }
  }
}
