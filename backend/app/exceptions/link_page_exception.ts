import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

export default class LinkPageException extends Exception {
  static code = 'E_LINK_PAGE'

  constructor(
    status: number,
    readonly key: string,
    readonly field?: string
  ) {
    super(key, { status })
  }

  async handle(error: this, ctx: HttpContext) {
    return ctx.response.status(error.status).json({
      errors: [{ message: ctx.i18n.t(`messages.linkPages.${error.key}`), field: error.field }],
    })
  }
}
