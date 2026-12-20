import Server from '#models/server'
import type User from '#models/user'
import { storeFaviconIfChanged } from '#services/server_favicon'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import DuplicateDetectionService from '#services/duplicate_detection_service'
import { type CreateServerValidator, type UpdateServerValidator } from '#validators/server'
import { deriveServerWebsite } from '#utils/server_website'
import {
  INTERACTIVE_PING_TIMEOUT,
  isPingPossible,
  pingMinecraftServer,
} from '../../minecraft-ping/minecraft_ping.js'
import type { NormalizedPing } from '../../minecraft-ping/minecraft_ping.js'
import type { ServerType } from '../constants/server_type.js'
import WebhookService from '#services/webhook_service'

type CreateServerData = Awaited<ReturnType<typeof CreateServerValidator.validate>>
type UpdateServerData = Awaited<ReturnType<typeof UpdateServerValidator.validate>>
type Duplicate = NonNullable<Awaited<ReturnType<typeof DuplicateDetectionService.findDuplicate>>>

export type ServerRegisterResult =
  | { status: 'unreachable' }
  | { status: 'duplicate'; duplicate: Duplicate }
  | { status: 'created'; server: Server }

export type ServerUpdateResult = { status: 'unreachable' } | { status: 'updated'; server: Server }

/**
 * Orchestration de l'inscription et de la mise à jour d'un serveur — extraite du
 * controller pour être testable sans `HttpContext`. Regroupe au même endroit le
 * ping, le fingerprinting, la détection de doublon et la synchronisation de la
 * taxonomie (catégories / langues).
 *
 * NB : la création fait un ping complet (source des empreintes de doublon), tandis
 * que la mise à jour se contente d'un test de joignabilité booléen (`isPingPossible`).
 * Cette asymétrie est volontairement préservée à l'identique du comportement
 * historique — refaire un fingerprint à l'update rouvrirait la question de
 * l'auto-détection de doublon (un serveur détecté comme doublon de lui-même).
 */
export default class ServerRegistrationService {
  /**
   * Ping interactif isolé comme point d'injection : les tests le remplacent par un
   * stub pour rester hermétiques. Pas de `readonly` (cf. ServerOwnershipService).
   *
   * `detailed` : un seul serveur à traiter, on peut dépenser l'appel dédié qui ramène
   * le favicon d'un hébergeur mutualisé — c'est ici que l'icône et les empreintes de
   * doublon sont établies (cf. host_providers).
   */
  static pingServer: (type: ServerType, address: string, port: number) => Promise<NormalizedPing> =
    (type, address, port) =>
      pingMinecraftServer(type, address, port, INTERACTIVE_PING_TIMEOUT, { detailed: true })

  static async register(data: CreateServerData, user: User): Promise<ServerRegisterResult> {
    const type = data.type ?? 'java'

    // Ping interactif : test de joignabilité ET source des empreintes de doublon.
    let pingData: NormalizedPing | null = null
    try {
      pingData = await this.pingServer(type, data.address, data.port)
    } catch {
      pingData = null
    }
    if (!pingData) return { status: 'unreachable' }

    const fingerprint = await DuplicateDetectionService.fingerprint(
      data.address,
      data.port,
      pingData
    )
    const duplicate = await DuplicateDetectionService.findDuplicate(fingerprint)
    if (duplicate) return { status: 'duplicate', duplicate }

    const { categories, languages, ...dataToCreate } = data

    // Website : fourni par le propriétaire, sinon dérivé de l'adresse.
    const website = dataToCreate.website ?? deriveServerWebsite(data.address)

    const server = await Server.create({
      ...dataToCreate,
      type,
      website,
      version: fingerprint.version,
      faviconHash: fingerprint.faviconHash,
      resolvedEndpoint: fingerprint.resolvedEndpoint,
      motdHash: fingerprint.motdHash,
      moderationStatus: 'pending',
    })

    await server.related('categories').attach(await Server.resolveCategoryIds(categories))
    await server.related('languages').attach(await Server.resolveLanguageIds(languages))
    await server.related('user').associate(user)
    await this.recordFirstPing(server, pingData)
    await WebhookService.notifyServerSubmitted(server, user)

    return { status: 'created', server }
  }

  /**
   * Le ping d'inscription est déjà fait : on l'exploite tout de suite (icône, version,
   * compteurs, premier relevé) au lieu d'attendre le prochain passage du scheduler.
   */
  private static async recordFirstPing(server: Server, ping: NormalizedPing): Promise<void> {
    const now = DateTime.now()
    const online = ping.players?.online ?? 0
    const max = ping.players?.max ?? 0

    await storeFaviconIfChanged(server, ping.favicon)
    server.lastPlayerCount = online
    server.lastMaxCount = max
    server.lastStatsAt = now
    server.lastOnlineAt = now
    server.peakPlayerCount = online
    server.peakPlayerAt = now
    server.nextPingAt = now.plus({ minutes: 10 })
    await server.save()

    await db
      .table('server_stats')
      .insert({
        server_id: server.id,
        player_count: online,
        max_count: max,
        created_at: now.toJSDate(),
      })
      .onConflict()
      .ignore()
  }

  static async update(server: Server, data: UpdateServerData): Promise<ServerUpdateResult> {
    const { categories, languages, ...dataToUpdate } = data

    // Si l'adresse change sans website explicite, on le re-dérive.
    if (dataToUpdate.website === undefined && data.address) {
      const derived = deriveServerWebsite(data.address)
      if (derived) dataToUpdate.website = derived
    }

    const successPing = await isPingPossible(
      data.type ?? server.type,
      data.address ?? server.address,
      data.port ?? server.port
    )
    if (!successPing) return { status: 'unreachable' }

    if (categories) {
      await server.related('categories').sync(await Server.resolveCategoryIds(categories))
    }
    if (languages) {
      await server.related('languages').sync(await Server.resolveLanguageIds(languages))
    }

    const saved = await server.merge(dataToUpdate).save()
    return { status: 'updated', server: saved }
  }
}
