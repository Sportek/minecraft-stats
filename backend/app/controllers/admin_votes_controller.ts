import VoteModerationService from '#services/vote_moderation_service'
import { AdminVoteDayValidator, ModerateVotesValidator } from '#validators/admin_vote'
import type { HttpContext } from '@adonisjs/core/http'

export default class AdminVotesController {
  /**
   * @index
   * @operationId adminListVoteDays
   * @tag VOTE MODERATION
   * @summary List daily vote counts per server, spikes first (admin)
   * @description One entry per server and per UTC day over the last 14 days, compared with the server's daily average over the previous 30 days. Admin only.
   * @responseBody 200 - [{"serverId": 1, "serverName": "Example", "day": "2026-07-04", "votes": 42, "invalidated": 0, "networks": 3, "topNetworkVotes": 30, "average": 2.5, "isSpike": true}]
   * @responseBody 403 - {"error": "Access denied. Admin privileges required."}
   */
  async index() {
    return VoteModerationService.listDays()
  }

  /**
   * @show
   * @operationId adminListVotesOfDay
   * @tag VOTE MODERATION
   * @summary List the votes a server received on a given day (admin)
   * @description Returns up to 500 votes, newest first. `network` is the keyed hash of the voter's IPv4 address or IPv6 /64. Admin only.
   * @paramPath serverId - Server id - @type(number) @required
   * @paramPath day - UTC day (YYYY-MM-DD) - @type(string) @required
   * @responseBody 200 - [{"id": 1, "username": "Notch", "country": "CA", "network": "9f2c", "createdAt": "2026-07-04T13:30:00.000Z", "invalidatedAt": "2026-07-05T09:00:00.000Z"}]
   */
  async show({ params }: HttpContext) {
    const { serverId, day } = await AdminVoteDayValidator.validate(params)
    return VoteModerationService.listVotes(serverId, day)
  }

  /**
   * @update
   * @operationId adminModerateVotes
   * @tag VOTE MODERATION
   * @summary Invalidate or restore votes (admin)
   * @description Applies to all votes of a server on a UTC day, optionally narrowed to one network or a list of vote ids. Invalidated votes leave the counters and rankings but still count for the cooldown. Admin only.
   * @requestBody <ModerateVotesValidator>
   * @responseBody 200 - {"changed": 12}
   */
  async update({ request }: HttpContext) {
    const { invalidated, ...selection } = await request.validateUsing(ModerateVotesValidator)
    return { changed: await VoteModerationService.setInvalidated(selection, invalidated) }
  }
}
