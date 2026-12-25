function env(key: string, fallback?: string): string {
  const value = process.env[key] || fallback
  if (value === undefined) throw new Error(`Missing environment variable: ${key}`)
  return value
}

const withoutTrailingSlash = (url: string) => url.replace(/\/$/, '')

function rendererConfig() {
  const { CARDS_URL, RENDER_API_URL, RENDER_API_KEY } = process.env
  if (!CARDS_URL || !RENDER_API_URL || !RENDER_API_KEY) return null

  return {
    cardsUrl: withoutTrailingSlash(CARDS_URL),
    renderUrl: withoutTrailingSlash(RENDER_API_URL),
    renderKey: RENDER_API_KEY,
  }
}

export function loadConfig() {
  const websiteUrl = withoutTrailingSlash(env('WEBSITE_URL', 'https://minecraft-stats.com'))
  return {
    token: env('DISCORD_BOT_TOKEN'),
    apiUrl: withoutTrailingSlash(env('API_URL', 'http://localhost:9000/api/v1')),
    websiteUrl,
    assetsUrl: withoutTrailingSlash(env('ASSETS_URL', websiteUrl)),
    renderer: rendererConfig(),
    apiToken: process.env.BOT_API_TOKEN || null,
    database: {
      host: env('DB_HOST', 'localhost'),
      port: Number(env('DB_PORT', '5432')),
      user: env('DB_USER', 'discord_bot'),
      password: env('DB_PASSWORD', 'discord_bot'),
      database: env('DB_DATABASE', 'discord_bot'),
    },
  }
}

export type Config = ReturnType<typeof loadConfig>
