import env from '#start/env'
import logger from '@adonisjs/core/services/logger'
import redis from '@adonisjs/redis/services/main'
import { createHmac } from 'node:crypto'

const DEDUPE_SECONDS = 30 * 60

// Only a salted fingerprint is kept, and only for the deduplication window.
export async function isRepeatVisit(scope: string, ip: string | null, userAgent: string) {
  const fingerprint = createHmac('sha256', env.get('APP_KEY'))
    .update(`${ip ?? ''}|${userAgent}`)
    .digest('hex')
  try {
    const key = `mcstats:${scope}:${fingerprint}`
    return (await redis.set(key, '1', 'EX', DEDUPE_SECONDS, 'NX')) === null
  } catch (error) {
    logger.warn({ err: error.message }, 'VISITOR DEDUPE: unavailable')
    return false
  }
}
