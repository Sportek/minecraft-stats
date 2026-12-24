export type Banner = 'server' | 'rankings' | 'vote'

const BANNERS: Banner[] = ['server', 'rankings', 'vote']
const RETRY_INTERVAL_MS = 60 * 60_000

const available = new Set<Banner>()

export const bannerUrl = (websiteUrl: string, banner: Banner) =>
  available.has(banner) ? `${websiteUrl}/discord/${banner}.png` : null

// A missing image would show as broken in every message, so only link the ones the site serves.
export async function loadBanners(websiteUrl: string, fetcher: typeof fetch = fetch) {
  for (const banner of BANNERS) {
    try {
      const response = await fetcher(`${websiteUrl}/discord/${banner}.png`, { method: 'HEAD' })
      if (response.headers.get('content-type')?.startsWith('image/')) available.add(banner)
    } catch (error) {
      console.warn(`Banner ${banner} not checked:`, error)
    }
  }
  setTimeout(() => loadBanners(websiteUrl, fetcher), RETRY_INTERVAL_MS).unref()
}
