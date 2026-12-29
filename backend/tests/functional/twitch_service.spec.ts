import TwitchService, { twitchLogin } from '#services/twitch_service'
import env from '#start/env'
import redis from '@adonisjs/redis/services/main'
import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'

const login = () => `t${randomUUID().replace(/-/g, '').slice(0, 12)}`

const live = {
  title: 'Building a city',
  game_name: 'Minecraft',
  viewer_count: 42,
  started_at: '2026-12-29T15:00:00Z',
  thumbnail_url: 'https://static-cdn.jtvnw.net/previews-ttv/live-{width}x{height}.jpg',
}

const archive = {
  title: 'Yesterday',
  url: 'https://www.twitch.tv/videos/1',
  created_at: '2026-12-28T15:00:00Z',
  duration: '2h3m4s',
  thumbnail_url: 'https://static-cdn.jtvnw.net/cf_vods/thumb-%{width}x%{height}.jpg',
}

// Every test uses its own user id so nothing is read from another test's cache.
function fakeTwitch(data: { streams?: object[]; videos?: object[]; users?: object[] }) {
  const calls: string[] = []
  const userId = randomUUID()
  const users = [{ id: userId, display_name: 'Nova', profile_image_url: 'https://img/a.png' }]
  globalThis.fetch = (async (input: string | URL) => {
    const url = new URL(input)
    calls.push(url.pathname)
    if (url.pathname === '/oauth2/token') {
      return Response.json({ access_token: 'token', expires_in: 3600 })
    }
    const resource = url.pathname.split('/').pop() as 'streams' | 'videos' | 'users'
    return Response.json({ data: data[resource] ?? (resource === 'users' ? users : []) })
  }) as typeof fetch
  return calls
}

test.group('Twitch service', (group) => {
  const originalFetch = globalThis.fetch

  // Redis connects lazily and refuses commands until then.
  group.setup(async () => {
    while (
      await redis.ping().then(
        () => false,
        () => true
      )
    ) {
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
  })

  group.each.setup(() => {
    env.set('TWITCH_CLIENT_ID', 'id')
    env.set('TWITCH_CLIENT_SECRET', 'secret')
    TwitchService.forgetToken()
    return () => {
      globalThis.fetch = originalFetch
      env.set('TWITCH_CLIENT_ID', '')
      env.set('TWITCH_CLIENT_SECRET', '')
    }
  })

  test('reads the login of a channel address: {$i}')
    .with([
      ['https://www.twitch.tv/NovaBuilds', 'novabuilds'],
      ['https://twitch.tv/nova_builds/about', 'nova_builds'],
      ['https://www.twitch.tv/videos/123', null],
      ['https://www.twitch.tv/', null],
      ['https://youtube.com/@nova', null],
      ['nova', null],
    ] as const)
    .run(({ assert }, [url, expected]) => {
      assert.equal(twitchLogin(url), expected)
    })

  test('returns the running stream, cached between visits', async ({ assert }) => {
    const calls = fakeTwitch({ streams: [live] })
    const name = login()

    const first = await TwitchService.status(name)
    const second = await TwitchService.status(name)

    assert.equal(first!.stream!.viewers, 42)
    assert.equal(
      first!.stream!.thumbnailUrl,
      'https://static-cdn.jtvnw.net/previews-ttv/live-640x360.jpg'
    )
    assert.isNull(first!.lastVideo)
    assert.deepEqual(second, first)
    assert.deepEqual(calls, ['/oauth2/token', '/helix/users', '/helix/streams'])
    assert.isAtMost(await redis.ttl(`mcstats:twitch:status:${name}`), 60)
  })

  test('falls back to the last broadcast when offline', async ({ assert }) => {
    fakeTwitch({ videos: [archive] })

    const status = await TwitchService.status(login())

    assert.isNull(status!.stream)
    assert.equal(
      status!.lastVideo!.thumbnailUrl,
      'https://static-cdn.jtvnw.net/cf_vods/thumb-640x360.jpg'
    )
  })

  test('gives nothing for an unknown channel', async ({ assert }) => {
    fakeTwitch({ users: [] })

    assert.isNull(await TwitchService.status(login()))
  })

  test('knows nothing without credentials, without calling Twitch', async ({ assert }) => {
    env.set('TWITCH_CLIENT_SECRET', '')
    const calls = fakeTwitch({ streams: [live] })

    const status = await TwitchService.status(login())

    assert.isFalse(status!.available)
    assert.isNull(status!.stream)
    assert.isEmpty(calls)
  })

  test('does not call Twitch again right after a failure', async ({ assert }) => {
    let calls = 0
    globalThis.fetch = (async () => {
      calls++
      return new Response('', { status: 503 })
    }) as typeof fetch
    const name = login()

    await TwitchService.status(name)
    const status = await TwitchService.status(name)

    assert.isFalse(status!.available)
    assert.equal(calls, 1)
  })
})
