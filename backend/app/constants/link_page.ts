import env from '#start/env'
export const LINK_BLOCK_TYPES = [
  'section',
  'link',
  'card',
  'server',
  'icons',
  'youtube',
  'twitch',
] as const
export type LinkBlockType = (typeof LINK_BLOCK_TYPES)[number]

export const COMPACTABLE_BLOCK_TYPES: LinkBlockType[] = ['link', 'server', 'youtube', 'twitch']

export const LINK_ITEMS_PER_BLOCK: Record<LinkBlockType, { min: number; max: number }> = {
  section: { min: 0, max: 0 },
  link: { min: 1, max: 1 },
  card: { min: 0, max: 4 },
  server: { min: 0, max: 0 },
  icons: { min: 1, max: 10 },
  youtube: { min: 1, max: 1 },
  twitch: { min: 1, max: 1 },
}

export const LINK_PAGE_THEMES = ['auto', 'light', 'dark'] as const
export type LinkPageTheme = (typeof LINK_PAGE_THEMES)[number]

export const LINK_PLATFORM_GROUPS = ['video', 'social', 'other'] as const
export type LinkPlatformGroup = (typeof LINK_PLATFORM_GROUPS)[number]

export const MAX_BLOCKS_PER_PAGE = 50
export const MAX_HANDLES_PER_PAGE = 3

// Below this a page stays out of search results and the directory: empty pages would hurt the site.
export const INDEXABLE_MIN_AGE_DAYS = 7
export const INDEXABLE_MIN_LINKS = 3

export const HANDLE_PATTERN = /^[a-z0-9][a-z0-9_-]{2,29}$/

// Compared without `-` and `_`, so `mine_craft` is reserved too.
export const RESERVED_HANDLES = new Set([
  'account',
  'admin',
  'administrator',
  'api',
  'blog',
  'creators',
  'help',
  'links',
  'login',
  'microsoft',
  'minecraft',
  'minecraftstats',
  'moderator',
  'mojang',
  'official',
  'register',
  'root',
  'security',
  'staff',
  'support',
  'system',
  'www',
])

export const LINK_SHORTENERS = [
  'bit.ly',
  'bitly.com',
  'buff.ly',
  'cutt.ly',
  'goo.gl',
  'is.gd',
  'ow.ly',
  'rb.gy',
  'rebrand.ly',
  'shorturl.at',
  't.co',
  't.ly',
  'tiny.cc',
  'tinyurl.com',
]

export const linkPagesEnabled = () =>
  env.get('LINK_PAGES_ENABLED') ?? env.get('NODE_ENV') !== 'production'
