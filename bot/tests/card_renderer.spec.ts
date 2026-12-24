import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CardRenderer } from '../src/clients/card_renderer.js'

const OPTIONS = { cardsUrl: 'http://site', renderUrl: 'http://render', renderKey: 'secret' }

test('sends the card of the website to the renderer, once per query', async () => {
  const calls: string[] = []
  const fetcher = (async (url: string, init?: RequestInit) => {
    calls.push(url)
    if (url.startsWith('http://site')) return Response.json({ html: '<p/>', css: '', width: 800 })
    assert.equal((init?.headers as Record<string, string>).authorization, 'Bearer secret')
    assert.equal(JSON.parse(String(init?.body)).deviceScaleFactor, 2)
    return new Response('png')
  }) as typeof fetch
  const renderer = new CardRenderer(OPTIONS, fetcher)

  const image = await renderer.render({ card: 'server', id: 1, lang: 'fr' })
  await renderer.render({ card: 'server', id: 1, lang: 'fr' })

  assert.equal(String(image), 'png')
  assert.deepEqual(calls, [
    'http://site/api/discord-cards?card=server&id=1&lang=fr',
    'http://render/render',
  ])
})

test('gives no image when unconfigured or when the renderer fails', async () => {
  const failing = (async () => new Response('', { status: 503 })) as typeof fetch

  assert.equal(await new CardRenderer(null).render({ card: 'top' }), null)
  assert.equal(await new CardRenderer(OPTIONS, failing).render({ card: 'top' }), null)
})
