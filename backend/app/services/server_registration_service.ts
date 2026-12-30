import Server from '#models/server'
import type User from '#models/user'
import ServerPingService from '#services/server_ping_service'
import DuplicateDetectionService from '#services/duplicate_detection_service'
import {
  type CreateServerValidator,
  type PreviewServerValidator,
  type UpdateServerValidator,
} from '#validators/server'
import { resolvesToPublicIp } from '#validators/helpers'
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

export type ServerPreviewResult =
  | { status: 'unreachable' }
  | { status: 'tracked'; server: Server | null }
  | { status: 'found'; version: string | null; players: number; maxPlayers: number }

type PreviewServerData = Awaited<ReturnType<typeof PreviewServerValidator.validate>>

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

  static resolvesPublicly: (host: string) => Promise<boolean> = resolvesToPublicIp

  /**
   * What registering this address would meet, without storing anything. A tracked server is
   * only named when its page is public: hidden and unapproved ones must stay unknown.
   */
  static async preview(data: PreviewServerData): Promise<ServerPreviewResult> {
    // The ping is sent on behalf of a visitor: a name pointing inside the network must not be probed.
    if (!(await this.resolvesPublicly(data.address))) return { status: 'unreachable' }

    const pingData = await this.tryPing(data.type, data.address, data.port)
    if (!pingData) return { status: 'unreachable' }

    const fingerprint = await DuplicateDetectionService.fingerprint(
      data.address,
      data.port,
      pingData
    )
    const duplicate = await DuplicateDetectionService.findDuplicate(fingerprint)
    if (duplicate) {
      const { server } = duplicate
      const isPublic = !server.hiddenAt && server.moderationStatus === 'approved'
      return { status: 'tracked', server: isPublic ? server : null }
    }

    return {
      status: 'found',
      version: fingerprint.version,
      players: pingData.players.online,
      maxPlayers: pingData.players.max,
    }
  }

  private static async tryPing(
    type: ServerType,
    address: string,
    port: number
  ): Promise<NormalizedPing | null> {
    try {
      return await this.pingServer(type, address, port)
    } catch {
      return null
    }
  }

  static async register(data: CreateServerData, user: User): Promise<ServerRegisterResult> {
    const type = data.type ?? 'java'

    // Ping interactif : test de joignabilité ET source des empreintes de doublon.
    const pingData = await this.tryPing(type, data.address, data.port)
    if (!pingData) return { status: 'unreachable' }

    const fingerprint = await DuplicateDetectionService.fingerprint(
      data.address,
      data.port,
      pingData
    )
    const duplicate = await DuplicateDetectionService.findDuplicate(fingerprint)
    if (duplicate) return { status: 'duplicate', duplicate }

    const { categories, languages, ...dataToCreate } = data

    const server = await Server.create({
      ...dataToCreate,
      type,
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

  private static async recordFirstPing(server: Server, ping: NormalizedPing): Promise<void> {
    const row = await ServerPingService.applyPing(server, ping, new Date())
    await server.save()
    await ServerPingService.storeStats([row])
  }

  static async update(server: Server, data: UpdateServerData): Promise<ServerUpdateResult> {
    const { categories, languages, ...dataToUpdate } = data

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
