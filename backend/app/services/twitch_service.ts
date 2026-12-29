import env from '#start/env'
import logger from '@adonisjs/core/services/logger'
import redis from '@adonisjs/redis/services/main'

const TOKEN_URL = 'https://id.twitch.tv/oauth2/token'
const API_URL = 'https://api.twitch.tv/helix'
const TIMEOUT_MS = 4000

const STATUS_CACHE_SECONDS = 60
const VIDEO_CACHE_SECONDS = 15 * 60
const CHANNEL_CACHE_SECONDS = 24 * 60 * 60

const RESERVED_PATHS = new Set(['directory', 'downloads', 'p', 'search', 'settings', 'videos'])

export interface TwitchChannel {
  id: string
  name: string
  avatarUrl: string
}

export interface TwitchStream {
  title: string
  game: string
  viewers: number
  startedAt: string
  thumbnailUrl: string
}

export interface TwitchVideo {
  title: string
  url: string
  publishedAt: string
  duration: string
  thumbnailUrl: string | null
}

export interface TwitchStatus {
  login: string
  name: string
  avatarUrl: string | null
  /** `false` without credentials or during a Twitch outage: nothing is known about the stream. */
  available: boolean
  stream: TwitchStream | null
  lastVideo: TwitchVideo | null
}

const thumbnail = (template: string) =>
  template.replace(/%?\{width\}/, '640').replace(/%?\{height\}/, '360')

export function twitchLogin(url: string): string | null {
  if (!URL.canParse(url)) return null
  const { hostname, pathname } = new URL(url)
  if (!['twitch.tv', 'www.twitch.tv', 'm.twitch.tv'].includes(hostname)) return null
  const login = pathname.split('/')[1]?.toLowerCase() ?? ''
  return /^[a-z0-9_]{3,25}$/.test(login) && !RESERVED_PATHS.has(login) ? login : null
}

export default class TwitchService {
  private static token: { value: string; expiresAt: number } | null = null

  static get configured(): boolean {
    return !!env.get('TWITCH_CLIENT_ID') && !!env.get('TWITCH_CLIENT_SECRET')
  }

  /** `null` when Twitch has no such channel. */
  static async status(login: string): Promise<TwitchStatus | null> {
    const unknown = {
      login,
      name: login,
      avatarUrl: null,
      available: false,
      stream: null,
      lastVideo: null,
    }
    if (!this.configured) return unknown
    return this.cached(`status:${login}`, STATUS_CACHE_SECONDS, async () => {
      try {
        const channel = await this.channel(login)
        if (!channel) return null
        const stream = await this.stream(channel.id)
        return {
          login,
          name: channel.name,
          avatarUrl: channel.avatarUrl,
          available: true,
          stream,
          lastVideo: stream ? null : await this.lastVideo(channel.id),
        }
      } catch (error) {
        logger.warn({ err: (error as Error).message, login }, 'TWITCH: status unavailable')
        // Cached like an answer, so an outage does not slow down every visit.
        return unknown
      }
    })
  }

  static forgetToken() {
    this.token = null
  }

  private static channel(login: string) {
    return this.cached<TwitchChannel>(`channel:${login}`, CHANNEL_CACHE_SECONDS, async () => {
      const [user] = await this.helix<{
        id: string
        display_name: string
        profile_image_url: string
      }>('users', { login })
      return user
        ? { id: user.id, name: user.display_name, avatarUrl: user.profile_image_url }
        : null
    })
  }

  private static async stream(userId: string): Promise<TwitchStream | null> {
    const [stream] = await this.helix<{
      title: string
      game_name: string
      viewer_count: number
      started_at: string
      thumbnail_url: string
    }>('streams', { user_id: userId })
    if (!stream) return null
    return {
      title: stream.title,
      game: stream.game_name,
      viewers: stream.viewer_count,
      startedAt: stream.started_at,
      thumbnailUrl: thumbnail(stream.thumbnail_url),
    }
  }

  private static lastVideo(userId: string) {
    return this.cached<TwitchVideo>(`video:${userId}`, VIDEO_CACHE_SECONDS, async () => {
      const [video] = await this.helix<{
        title: string
        url: string
        created_at: string
        duration: string
        thumbnail_url: string
      }>('videos', { user_id: userId, type: 'archive', first: '1' })
      return video
        ? {
            title: video.title,
            url: video.url,
            publishedAt: video.created_at,
            duration: video.duration,
            // Empty while Twitch is still processing the broadcast.
            thumbnailUrl: video.thumbnail_url ? thumbnail(video.thumbnail_url) : null,
          }
        : null
    })
  }

  // "Nothing" is cached too: an offline channel must not call Twitch on every visit.
  private static async cached<T>(
    key: string,
    seconds: number,
    load: () => Promise<T | null>
  ): Promise<T | null> {
    const cacheKey = `mcstats:twitch:${key}`
    const hit = await redis.get(cacheKey).catch(() => null)
    if (hit !== null) return JSON.parse(hit)
    const value = await load()
    await redis
      .set(cacheKey, JSON.stringify(value), 'EX', seconds)
      .catch((error) => logger.warn({ err: error.message }, 'TWITCH: cache unavailable'))
    return value
  }

  private static async helix<T>(
    path: string,
    query: Record<string, string>,
    retry = true
  ): Promise<T[]> {
    const response = await fetch(`${API_URL}/${path}?${new URLSearchParams(query)}`, {
      headers: {
        'Authorization': `Bearer ${await this.appToken()}`,
        'Client-Id': env.get('TWITCH_CLIENT_ID')!,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    // An app token can be revoked before it expires.
    if (response.status === 401 && retry) {
      this.forgetToken()
      return this.helix(path, query, false)
    }
    if (!response.ok) throw new Error(`Helix ${path} answered ${response.status}`)
    const body = (await response.json()) as { data: T[] }
    return body.data
  }

  private static async appToken(): Promise<string> {
    if (this.token && this.token.expiresAt > Date.now()) return this.token.value
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        client_id: env.get('TWITCH_CLIENT_ID')!,
        client_secret: env.get('TWITCH_CLIENT_SECRET')!,
        grant_type: 'client_credentials',
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) throw new Error(`Twitch token answered ${response.status}`)
    const body = (await response.json()) as { access_token: string; expires_in: number }
    this.token = {
      value: body.access_token,
      expiresAt: Date.now() + (body.expires_in - 60) * 1000,
    }
    return this.token.value
  }
}
