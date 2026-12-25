export interface RendererOptions {
  cardsUrl: string
  renderUrl: string
  renderKey: string
}

export type CardQuery = Record<string, string | number>

const TIMEOUT_MS = 12_000
const TTL_MS = 60_000

/** Turns a card of the website into a PNG through the Kubot render API. */
export class CardRenderer {
  private readonly cache = new Map<string, { expiresAt: number; image: Promise<Buffer | null> }>()

  constructor(
    private readonly options: RendererOptions | null,
    private readonly fetcher: typeof fetch = fetch
  ) {}

  /** Null when rendering is not set up or fails: callers then post their text version. */
  render(query: CardQuery): Promise<Buffer | null> {
    if (!this.options) return Promise.resolve(null)

    const search = new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)]))
    const key = search.toString()
    const cached = this.cache.get(key)
    if (cached && cached.expiresAt > Date.now()) return cached.image

    const image = this.request(this.options, key).catch((error) => {
      console.warn(`Card ${key} not rendered:`, error)
      this.cache.delete(key)
      return null
    })
    this.cache.set(key, { expiresAt: Date.now() + TTL_MS, image })
    return image
  }

  private async request({ cardsUrl, renderUrl, renderKey }: RendererOptions, query: string) {
    const signal = AbortSignal.timeout(TIMEOUT_MS)
    const card = await this.fetcher(`${cardsUrl}/api/discord-cards?${query}`, { signal })
    if (!card.ok) throw new Error(`cards responded ${card.status}`)

    const template = (await card.json()) as { html: string; css: string; width: number }
    const rendered = await this.fetcher(`${renderUrl}/render`, {
      method: 'POST',
      headers: { authorization: `Bearer ${renderKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ...template, deviceScaleFactor: 2 }),
      signal,
    })
    if (!rendered.ok) throw new Error(`renderer responded ${rendered.status}`)

    return Buffer.from(await rendered.arrayBuffer())
  }
}
