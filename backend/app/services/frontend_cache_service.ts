import env from '#start/env'
import logger from '@adonisjs/core/services/logger'
import { SUPPORTED_LOCALES } from '../constants/locales.js'

export default class FrontendCacheService {
  /** Best effort: without it, or if it fails, the page refreshes on its own within a minute. */
  static async revalidateLinkPages(handles: string[]): Promise<void> {
    const url = env.get('FRONTEND_INTERNAL_URL')
    const token = env.get('REVALIDATE_TOKEN')
    if (!url || !token || handles.length === 0) return

    const paths = SUPPORTED_LOCALES.flatMap((locale) =>
      handles.map((handle) => `/${locale}/link-page/${handle}`)
    )
    try {
      const response = await fetch(`${url}/api/revalidate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-revalidate-token': token },
        body: JSON.stringify({ paths }),
        signal: AbortSignal.timeout(3000),
      })
      if (!response.ok) logger.warn({ status: response.status }, 'REVALIDATE: request refused')
    } catch (error) {
      logger.warn({ err: error.message }, 'REVALIDATE: frontend unreachable')
    }
  }
}
