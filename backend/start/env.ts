/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),
  WEBSITE_URL: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Variables for configuring database connection
  |----------------------------------------------------------
  */
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the mail package
  |----------------------------------------------------------
  */
  RESEND_API_KEY: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring ally package
  |----------------------------------------------------------
  */
  DISCORD_CLIENT_ID: Env.schema.string(),
  DISCORD_CLIENT_SECRET: Env.schema.string(),
  GOOGLE_CLIENT_ID: Env.schema.string(),
  GOOGLE_CLIENT_SECRET: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Cloudflare Turnstile (captcha on email/password auth)
  |----------------------------------------------------------
  | Optional: when unset, captcha verification is skipped (dev/tests).
  */
  TURNSTILE_SECRET_KEY: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Prometheus scraping (GET /metrics)
  |----------------------------------------------------------
  | Bearer token expected from the Argus Prometheus. When unset,
  | /metrics answers 401 to everyone.
  */
  METRICS_TOKEN: Env.schema.string.optional(),

  // Bearer token of the Discord bot. When unset, /bot routes answer 401.
  BOT_API_TOKEN: Env.schema.string.optional(),

  // Link pages stay closed in production until this is `true`.
  LINK_PAGES_ENABLED: Env.schema.boolean.optional(),
  // Without it, links are saved without being checked against Google Web Risk.
  WEB_RISK_API_KEY: Env.schema.string.optional(),
  WEB_RISK_NIGHTLY_LIMIT: Env.schema.number.optional(),
  // Without them, Twitch blocks on link pages only show the channel link.
  TWITCH_CLIENT_ID: Env.schema.string.optional(),
  TWITCH_CLIENT_SECRET: Env.schema.string.optional(),
  // Both set: saving a page purges it from the frontend cache right away.
  FRONTEND_INTERNAL_URL: Env.schema.string.optional(),
  REVALIDATE_TOKEN: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the limiter package
  |----------------------------------------------------------
  */
  LIMITER_STORE: Env.schema.enum(['redis', 'database', 'memory'] as const),

  REDIS_HOST: Env.schema.string({ format: 'host' }),
  REDIS_PORT: Env.schema.number(),
  REDIS_PASSWORD: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the drive (file storage) package
  |----------------------------------------------------------
  | DRIVE_DISK selects the active disk (`fs` in dev, `s3` in prod).
  | The AWS and S3 vars are only required when DRIVE_DISK=s3.
  */
  DRIVE_DISK: Env.schema.enum.optional(['fs', 's3'] as const),
  AWS_ACCESS_KEY_ID: Env.schema.string.optional(),
  AWS_SECRET_ACCESS_KEY: Env.schema.string.optional(),
  AWS_REGION: Env.schema.string.optional(),
  S3_BUCKET: Env.schema.string.optional(),
  S3_CDN_URL: Env.schema.string.optional(),
})
