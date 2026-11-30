import Server from '#models/server'
import ServerModerationReview from '#models/server_moderation_review'
import type User from '#models/user'
import ServerModerationNotification from '#mails/server_moderation_notification'
import CacheService from '#services/cache_service'
import logger from '@adonisjs/core/services/logger'
import mail from '@adonisjs/mail/services/main'
import { DateTime } from 'luxon'
import { LanguageCode } from '../constants/languages.js'
import type { ModerationVerdict } from '../constants/server_moderation.js'

export default class ServerModerationService {
  static async listPending(): Promise<Server[]> {
    return Server.query()
      .apply((scopes) => scopes.withHidden())
      .where('moderation_status', 'pending')
      .orderBy('created_at', 'asc')
  }

  static async search(term: string): Promise<Server[]> {
    return Server.query()
      .apply((scopes) => scopes.withHidden())
      .where((query) => query.whereILike('name', `%${term}%`).orWhereILike('address', `%${term}%`))
      .orderBy('last_player_count', 'desc')
      .limit(25)
  }

  static async review(
    server: Server,
    reviewer: User,
    verdict: ModerationVerdict,
    note?: string
  ): Promise<ServerModerationReview> {
    const previousStatus = server.moderationStatus
    const review = await ServerModerationReview.create({
      serverId: server.id,
      verdict,
      reviewedBy: reviewer.id,
      note: note ?? null,
    })

    server.moderationStatus = verdict
    server.moderationReviewedAt = DateTime.now()
    if (verdict === 'approved') server.nextPingAt = null
    await server.save()

    await CacheService.invalidatePattern('paginate:*')
    await CacheService.invalidate(CacheService.SERVERS_LIST_KEY)

    if (previousStatus !== verdict) await this.notifyOwner(server, verdict)

    return review
  }

  private static async notifyOwner(server: Server, verdict: ModerationVerdict) {
    try {
      const owner = await server.related('user').query().first()
      if (!owner) return

      const locale = owner.locale ?? (await this.serverLocale(server))
      await mail.sendLater(new ServerModerationNotification(owner, server, verdict, locale))
    } catch (error) {
      logger.warn(
        { serverId: server.id, err: (error as Error).message },
        'MODERATION: owner email failed'
      )
    }
  }

  // Repli pour les comptes qui n'ont jamais choisi de langue : celle du serveur.
  private static async serverLocale(server: Server) {
    const isFrench = await server
      .related('languages')
      .query()
      .where('code', LanguageCode.FRENCH)
      .first()
    return isFrench ? 'fr' : 'en'
  }
}
