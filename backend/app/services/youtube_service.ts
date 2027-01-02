import CacheService from '#services/cache_service'
import { channelIdFromPage, parseFeed, type YoutubeFeed } from '#utils/youtube'
import logger from '@adonisjs/core/services/logger'
import redis from '@adonisjs/redis/services/main'

const FEED_URL = 'https://www.youtube.com/feeds/videos.xml?channel_id='
const TIMEOUT_MS = 5000
const VIDEO_COUNT = 4
const FRESH_MS = 3 * 60 * 60 * 1000
const RETRY_MS = 15 * 60 * 1000
const KEPT_SECONDS = 7 * 24 * 60 * 60
const RESOLVED_SECONDS = 24 * 60 * 60

interface CachedFeed {
  fetchedAt: number
  feed: YoutubeFeed | null
}

export class YoutubeUnavailableError extends Error {}

const feedKey = (channelId: string) => `mcstats:youtube:feed:${channelId}`

export default class YoutubeService {
  /** `null` when YouTube has no such channel; throws `YoutubeUnavailableError` when it cannot say. */
  static resolveChannelId(channelUrl: string): Promise<string | null> {
    return CacheService.cacheOrFetch(
      `mcstats:youtube:channel:${channelUrl}`,
      RESOLVED_SECONDS,
      async () => {
        const html = await this.download(channelUrl)
        if (html === null) return null
        const channelId = channelIdFromPage(html)
        if (!channelId) throw new YoutubeUnavailableError()
        return channelId
      }
    )
  }

  /** Latest videos, at most a few hours old. The last good answer outlives a YouTube outage. */
  static async feed(channelId: string): Promise<YoutubeFeed | null> {
    const cached = await this.read(channelId)
    if (cached && Date.now() - cached.fetchedAt < FRESH_MS) return cached.feed

    try {
      const xml = await this.download(`${FEED_URL}${channelId}`)
      if (xml === null) throw new YoutubeUnavailableError()
      const feed = parseFeed(xml, VIDEO_COUNT)
      await this.write(channelId, { fetchedAt: Date.now(), feed })
      return feed
    } catch (error) {
      logger.warn({ channelId, err: (error as Error).message }, 'YOUTUBE: feed unavailable')
      const feed = cached?.feed ?? null
      await this.write(channelId, { fetchedAt: Date.now() - FRESH_MS + RETRY_MS, feed })
      return feed
    }
  }

  private static async download(url: string): Promise<string | null> {
    let response: Response
    try {
      response = await fetch(url, {
        // Without this cookie, European servers get the consent screen instead of the page.
        headers: { 'Cookie': 'SOCS=CAI', 'Accept-Language': 'en' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch {
      throw new YoutubeUnavailableError()
    }
    if (response.status === 404) return null
    if (!response.ok) throw new YoutubeUnavailableError()
    return response.text()
  }

  private static async read(channelId: string): Promise<CachedFeed | null> {
    try {
      const value = await redis.get(feedKey(channelId))
      return value ? JSON.parse(value) : null
    } catch (error) {
      logger.warn({ err: (error as Error).message }, 'YOUTUBE: cache unavailable')
      return null
    }
  }

  private static async write(channelId: string, value: CachedFeed) {
    await redis
      .set(feedKey(channelId), JSON.stringify(value), 'EX', KEPT_SECONDS)
      .catch((error) => logger.warn({ err: error.message }, 'YOUTUBE: cache unavailable'))
  }
}
