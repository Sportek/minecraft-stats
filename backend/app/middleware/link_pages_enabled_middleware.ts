import { linkPagesEnabled } from '../constants/link_page.js'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class LinkPagesEnabledMiddleware {
  async handle({ response }: HttpContext, next: NextFn) {
    if (!linkPagesEnabled()) return response.notFound({ message: 'Not found' })
    return next()
  }
}
