import Server from '#models/server'
import ServerPolicy from '#policies/server_policy'
import AnalyticsService from '#services/analytics_service'
import ServerEventService from '#services/server_event_service'
import { isRobot } from '#utils/link_visitor'
import { ServerEventStatsValidator, ServerEventValidator } from '#validators/server_event'
import type { HttpContext } from '@adonisjs/core/http'

export default class ServerEventsController {
  /**
   * @store
   * @operationId recordServerEvent
   * @tag SERVER EVENTS
   * @summary Count an address copy or a website click on a server
   * @description Daily counters only: no cookie and no row per visitor. The same visitor counts once per 30 minutes, per server and type. Always answers 204, even when the event is ignored.
   * @paramPath id - The server id - @type(number) @required
   * @requestBody <ServerEventValidator>
   * @responseBody 204 - {}
   * @responseBody 422 - {"errors": [{"message": "Validation failed", "field": "type"}]}
   */
  async store({ params, request, response }: HttpContext) {
    const { type, source } = await request.validateUsing(ServerEventValidator)
    const userAgent = request.header('user-agent') ?? ''
    const serverId = Number(params.id)
    const server = Number.isInteger(serverId) ? await Server.find(serverId) : null
    if (server && !isRobot(userAgent)) {
      await ServerEventService.record(server, type, source ?? 'other', {
        ip: AnalyticsService.realIp(request),
        userAgent,
      })
    }
    return response.noContent()
  }

  /**
   * @index
   * @operationId getServerEventStats
   * @tag SERVER EVENTS
   * @summary Address copies and website clicks of a server, per day
   * @description Verified owner or admin only.
   * @paramPath id - The server id - @type(number) @required
   * @paramQuery days - Number of days up to today, 0 for everything. Defaults to 30. - @type(number) @example(30)
   * @responseBody 200 - {"trackedSince": "2026-12-01", "totals": {"copy": 48, "website": 12}, "previous": {"copy": 30, "website": 9}, "series": [{"date": "2026-12-01", "copy": 5, "website": 1}], "sources": [{"source": "rankings", "copy": 20, "website": 0}]}
   * @responseBody 403 - {"message": "Verify ownership of this server to see its statistics."}
   * @responseBody 404 - {"message": "Server not found"}
   */
  async index({ params, request, response, bouncer, i18n }: HttpContext) {
    const server = await Server.query()
      .apply((scopes) => scopes.withHidden())
      .where('id', params.id)
      .first()
    if (!server) {
      return response.notFound({ message: i18n.t('messages.servers.notFound') })
    }
    if (await bouncer.with(ServerPolicy).denies('viewEventStats', server)) {
      return response.forbidden({ message: i18n.t('messages.serverEvents.ownerOnly') })
    }

    const { days } = await request.validateUsing(ServerEventStatsValidator)
    return ServerEventService.summary(server, days ?? 30)
  }
}
