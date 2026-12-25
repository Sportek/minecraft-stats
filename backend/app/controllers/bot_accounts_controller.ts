import Server from '#models/server'
import ServerVote from '#models/server_vote'
import UserProvider from '#models/user_provider'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

export default class BotAccountsController {
  /**
   * @show
   * @operationId botAccount
   * @tag BOT
   * @summary Site account linked to a Discord user
   * @description Reserved to the Discord bot, which authenticates with a shared token.
   * @paramPath discordId - Discord user id - @type(string) @required
   * @responseBody 200 - {"username": "Alex", "servers": [{"id": 1, "name": "Server", "verified": true}], "monthlyVotes": 4}
   * @responseBody 401 - {"error": "Unauthorized"}
   * @responseBody 404 - {"message": "No account linked"}
   */
  async show({ params, response }: HttpContext) {
    const link = await UserProvider.query()
      .where('provider', 'discord')
      .where('provider_user_id', params.discordId)
      .whereNotNull('confirmed_at')
      .preload('user')
      .first()
    if (!link) {
      return response.notFound({ message: 'No account linked' })
    }

    const servers = await Server.query()
      .apply((scopes) => scopes.withHidden())
      .where('user_id', link.userId)
      .select('id', 'name', 'ownerVerifiedAt')
      .orderBy('name')
    const [votes] = await ServerVote.query()
      .where('user_id', link.userId)
      .whereNull('invalidated_at')
      .where('created_at', '>=', DateTime.now().startOf('month').toSQL())
      .count('* as total')

    return response.ok({
      username: link.user.username,
      servers: servers.map(({ id, name, ownerVerifiedAt }) => ({
        id,
        name,
        verified: ownerVerifiedAt !== null,
      })),
      monthlyVotes: Number(votes.$extras.total),
    })
  }
}
