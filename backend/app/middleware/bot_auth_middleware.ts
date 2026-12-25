import env from '#start/env'
import { safeEqual } from '@adonisjs/core/helpers'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class BotAuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const token = env.get('BOT_API_TOKEN')
    const authorization = ctx.request.header('authorization') ?? ''

    if (!token || !safeEqual(authorization, `Bearer ${token}`)) {
      return ctx.response.unauthorized({ error: 'Unauthorized' })
    }

    return next()
  }
}
