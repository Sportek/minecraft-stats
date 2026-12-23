import Server from '#models/server'
import ServerPolicy from '#policies/server_policy'
import VoteRewardService from '#services/vote_reward_service'
import { UpdateVoteRewardValidator } from '#validators/server_vote_reward'
import type { HttpContext } from '@adonisjs/core/http'

export default class ServerVoteRewardsController {
  /**
   * @show
   * @operationId getVoteRewardSettings
   * @tag VOTE REWARDS
   * @summary Get the vote reward settings of a server
   * @description Webhook and Votifier settings with the outcome of the last delivery. Secrets are never returned. Verified owner only.
   * @paramPath id - The server id - @type(number) @required
   * @responseBody 200 - {"webhook": {"url": "https://example.com/vote", "lastSentAt": "2026-07-04T13:30:00.000Z", "lastError": "http_500"}, "votifier": {"host": "play.example.com", "port": 8192, "lastSentAt": "2026-07-04T13:30:00.000Z", "lastError": "unreachable"}}
   * @responseBody 403 - {"message": "Verify ownership of this server to configure vote rewards."}
   * @responseBody 404 - {"message": "Server not found"}
   */
  async show(ctx: HttpContext) {
    const server = await this.ownedServer(ctx)
    if (!server) return

    return VoteRewardService.present(await VoteRewardService.find(server))
  }

  /**
   * @update
   * @operationId updateVoteRewardSettings
   * @tag VOTE REWARDS
   * @summary Set the vote reward settings of a server
   * @description Replaces both settings; `null` removes one. `webhookSecret` is returned only when a secret is generated. The Votifier token may be omitted to keep the stored one. Verified owner only.
   * @paramPath id - The server id - @type(number) @required
   * @requestBody <UpdateVoteRewardValidator>
   * @responseBody 200 - {"webhook": {"url": "https://example.com/vote"}, "votifier": {"host": "play.example.com", "port": 8192}, "webhookSecret": "9f2c"}
   * @responseBody 403 - {"message": "Verify ownership of this server to configure vote rewards."}
   * @responseBody 422 - {"errors": [{"message": "The Votifier token is required.", "field": "votifierToken"}]}
   */
  async update(ctx: HttpContext) {
    const server = await this.ownedServer(ctx)
    if (!server) return

    const settings = await ctx.request.validateUsing(UpdateVoteRewardValidator)
    const result = await VoteRewardService.save(server, settings)
    if (!result.ok) {
      const message = ctx.i18n.t('messages.voteRewards.tokenRequired')
      return ctx.response.unprocessableEntity({
        errors: [{ field: 'votifierToken', message }],
      })
    }

    return { ...VoteRewardService.present(result.reward), webhookSecret: result.newSecret }
  }

  /**
   * @test
   * @operationId testVoteRewards
   * @tag VOTE REWARDS
   * @summary Send a test vote to the configured webhook and Votifier
   * @description Sends a vote for the username `MinecraftStatsTest` (`voteId` is null) without recording it. Verified owner only.
   * @paramPath id - The server id - @type(number) @required
   * @responseBody 200 - {"webhook": {"url": "https://example.com/vote", "lastError": "http_500"}, "votifier": {"host": "play.example.com", "port": 8192, "lastError": "unreachable"}}
   * @responseBody 404 - {"message": "Server not found"}
   */
  async test(ctx: HttpContext) {
    const server = await this.ownedServer(ctx)
    if (!server) return

    const reward = await VoteRewardService.find(server)
    if (reward) {
      await VoteRewardService.deliver(reward, {
        id: null,
        username: 'MinecraftStatsTest',
        uuid: null,
      })
    }
    return VoteRewardService.present(reward)
  }

  /** Répond 404/403 lui-même et renvoie `null` quand l'accès est refusé. */
  private async ownedServer({ params, response, bouncer, i18n }: HttpContext) {
    const server = await Server.query()
      .apply((scopes) => scopes.withHidden())
      .where('id', params.id)
      .first()
    if (!server) {
      response.notFound({ message: i18n.t('messages.servers.notFound') })
      return null
    }
    if (await bouncer.with(ServerPolicy).denies('manageVoteRewards', server)) {
      response.forbidden({ message: i18n.t('messages.voteRewards.ownerOnly') })
      return null
    }
    return server
  }
}
