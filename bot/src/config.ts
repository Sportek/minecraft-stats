function env(key: string, fallback?: string): string {
  const value = process.env[key] || fallback
  if (value === undefined) throw new Error(`Missing environment variable: ${key}`)
  return value
}

const withoutTrailingSlash = (url: string) => url.replace(/\/$/, '')

export function loadConfig() {
  const websiteUrl = withoutTrailingSlash(env('WEBSITE_URL', 'https://minecraft-stats.com'))
  return {
    token: env('DISCORD_BOT_TOKEN'),
    apiUrl: withoutTrailingSlash(env('API_URL', 'http://localhost:9000/api/v1')),
    websiteUrl,
    assetsUrl: withoutTrailingSlash(env('ASSETS_URL', websiteUrl)),
    database: {
      host: env('DB_HOST', 'localhost'),
      port: Number(env('DB_PORT', '5432')),
      user: env('DB_USER', 'minecraft_stats'),
      password: env('DB_PASSWORD', 'minecraft_stats'),
      database: env('DB_DATABASE', 'minecraft_stats'),
    },
  }
}

export type Config = ReturnType<typeof loadConfig>
