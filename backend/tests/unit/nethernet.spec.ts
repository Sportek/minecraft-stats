import { test } from '@japa/runner'
import { pingNetherNet } from '../../minecraft-ping/nethernet.js'

function stubFetch(urls: string[], response: (url: string) => Response) {
  const realFetch = globalThis.fetch
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input)
    urls.push(url)
    return response(url)
  }) as typeof fetch
  return () => {
    globalThis.fetch = realFetch
  }
}

test.group('pingNetherNet', () => {
  test('lit les infos de /v1/join en HTTPS sur le port du serveur', async ({ assert, cleanup }) => {
    const urls: string[] = []
    cleanup(
      stubFetch(
        urls,
        () =>
          new Response(
            JSON.stringify({
              name: 'Linesia',
              protocol: 2259,
              version: '1.26.70',
              level: 'lobby',
              players: 27,
              maxPlayers: 1300,
              gameType: 0,
              onlineAuth: true,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
      )
    )

    const info = await pingNetherNet('play.linesia.net', 19132, 5000)

    assert.include(urls, 'https://play.linesia.net:19132/v1/join')
    assert.deepEqual(info, { name: 'Linesia', version: '1.26.70', players: 27, maxPlayers: 1300 })
  })

  test('se rabat sur le HTTP clair quand le serveur ne parle pas TLS', async ({
    assert,
    cleanup,
  }) => {
    cleanup(
      stubFetch([], (url) => {
        if (url.startsWith('https:')) throw new TypeError('fetch failed')
        return new Response(
          JSON.stringify({ name: 'BDS', version: '1.26.70', players: 3, maxPlayers: 10 }),
          { status: 200 }
        )
      })
    )

    const info = await pingNetherNet('203.0.113.7', 19132, 5000)

    assert.equal(info.players, 3)
  })

  test('rejette un serveur sans NetherNet', async ({ assert, cleanup }) => {
    cleanup(stubFetch([], () => new Response(null, { status: 404 })))

    await assert.rejects(() => pingNetherNet('mc.example.com', 19132, 5000), /404/)
  })

  test('rejette une réponse qui ne suit pas le format Mojang', async ({ assert, cleanup }) => {
    cleanup(stubFetch([], () => new Response(JSON.stringify({ hello: 'world' }), { status: 200 })))

    await assert.rejects(() => pingNetherNet('mc.example.com', 19132, 5000))
  })
})
