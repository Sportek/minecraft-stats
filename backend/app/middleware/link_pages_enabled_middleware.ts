import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class LinkPagesEnabledMiddleware {
  async handle({ response }: HttpContext, next: NextFn) {
    const enabled = env.get('LINK_PAGES_ENABLED') ?? env.get('NODE_ENV') !== 'production'
    if (!enabled) return response.notFound({ message: 'Not found' })
    return next()
  }
}
