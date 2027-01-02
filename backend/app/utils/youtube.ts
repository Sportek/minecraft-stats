const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com'])
const CHANNEL_PATH = /^\/(@[^/]+|channel\/UC[\w-]{22}|c\/[^/]+|user\/[^/]+)(\/|$)/

export interface YoutubeVideo {
  id: string
  title: string
  url: string
  publishedAt: string
  views: number | null
}

export interface YoutubeFeed {
  name: string
  videos: YoutubeVideo[]
}

/** The channel page behind an address, or `null` when it is not a YouTube channel. */
export function channelPageUrl(raw: string): string | null {
  const url = URL.parse(raw)
  if (!url || url.protocol !== 'https:' || !HOSTS.has(url.hostname)) return null
  const path = CHANNEL_PATH.exec(url.pathname)?.[1]
  return path ? `https://www.youtube.com/${path}` : null
}

export function channelIdFromPage(html: string): string | null {
  const canonical =
    /<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/
  return canonical.exec(html)?.[1] ?? null
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

function decode(text: string): string {
  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, code: string) => {
    if (code.startsWith('#x')) return String.fromCodePoint(Number.parseInt(code.slice(2), 16))
    if (code.startsWith('#')) return String.fromCodePoint(Number(code.slice(1)))
    return ENTITIES[code] ?? entity
  })
}

const tag = (xml: string, name: string) =>
  decode(new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1] ?? '')

export function parseFeed(xml: string, limit: number): YoutubeFeed {
  const [head, ...entries] = xml.split('<entry>')
  const videos = entries.slice(0, limit).map((entry) => {
    const id = tag(entry, 'yt:videoId')
    const link = /<link rel="alternate" href="([^"]+)"/.exec(entry)?.[1]
    const views = /<media:statistics views="(\d+)"/.exec(entry)?.[1]
    return {
      id,
      title: tag(entry, 'title'),
      url: link ? decode(link) : `https://www.youtube.com/watch?v=${id}`,
      publishedAt: tag(entry, 'published'),
      views: views === undefined ? null : Number(views),
    }
  })
  return { name: tag(head, 'title'), videos: videos.filter((video) => video.id) }
}
