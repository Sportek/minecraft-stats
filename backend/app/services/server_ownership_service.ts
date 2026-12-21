import Server from '#models/server'
import ServerOwnershipClaim from '#models/server_ownership_claim'
import User from '#models/user'
import OwnershipClaimReviewedNotification, {
  type ClaimDecision,
} from '#mails/ownership_claim_reviewed_notification'
import logger from '@adonisjs/core/services/logger'
import mail from '@adonisjs/mail/services/main'
import { flattenMotd } from '#utils/motd'
import { DateTime } from 'luxon'
import { randomBytes } from 'node:crypto'
import dns from 'node:dns'
import net from 'node:net'
import {
  INTERACTIVE_PING_TIMEOUT,
  pingMinecraftServer,
  type NormalizedPing,
} from '../../minecraft-ping/minecraft_ping.js'
import {
  TOKEN_TTL_DAYS,
  VERIFY_PREFIX,
  type OwnershipMethod,
} from '../constants/server_ownership.js'
import type { ServerType } from '../constants/server_type.js'
import WebhookService from '#services/webhook_service'

export type ClaimOutcome =
  | { status: 'ok'; claim: ServerOwnershipClaim }
  | { status: 'already_owner' }
  | { status: 'already_verified' }
  | { status: 'dns_unavailable' }

export type VerifyOutcome =
  | { status: 'verified'; server: Server }
  | { status: 'not_found_record' }
  | { status: 'unreachable' }
  | { status: 'no_claim' }
  | { status: 'expired' }
  | { status: 'already_verified' }

export type ReviewOutcome = { status: 'ok'; server: Server } | { status: 'already_verified' }

/** Résultat d'une recherche de preuve : trouvée, absente, ou serveur/hôte injoignable. */
type ProofResult = 'found' | 'missing' | 'unreachable'

/** Chaîne à publier (TXT DNS ou MOTD) pour prouver la propriété : `minecraft-stats-verify=<token>`. */
export function verificationValue(token: string): string {
  return `${VERIFY_PREFIX}=${token}`
}

/**
 * Un des enregistrements TXT contient-il la valeur attendue ? `resolveTxt` renvoie
 * chaque enregistrement en morceaux (chunks de 255 octets) qu'on recolle avant de
 * comparer. Comparaison insensible à la casse (le jeton est hexadécimal de toute façon).
 */
export function txtRecordsContainToken(records: string[][], expectedValue: string): boolean {
  const needle = expectedValue.toLowerCase()
  return records.some((chunks) => chunks.join('').toLowerCase().includes(needle))
}

/** Le texte (MOTD aplati) contient-il la valeur de vérification ? Insensible à la casse. */
export function textContainsToken(text: string, expectedValue: string): boolean {
  return text.toLowerCase().includes(expectedValue.toLowerCase())
}

/**
 * Réclamation de propriété d'un serveur. Trois chemins :
 *  - MOTD (self-service) : jeton inséré dans la MOTD, lu via ping. Couverture max.
 *  - DNS (self-service)  : jeton publié en TXT, sans coupure pour les joueurs.
 *  - Manuel (filet)      : preuve libre revue par un admin ou le support.
 *
 * Règle de conflit commune : une preuve technique transfère la propriété SAUF si le
 * serveur est déjà vérifié par quelqu'un d'autre — auquel cas la demande est bloquée
 * (redirection support/admin). Extrait du controller pour être testable sans HttpContext.
 */
export default class ServerOwnershipService {
  /**
   * Collaborateurs réseau isolés comme points d'injection : les tests les remplacent
   * par des stubs pour rester hermétiques (aucune requête DNS / aucun ping réel).
   *
   * NE PAS passer `readonly` (Sonar S1444 le suggère) : les tests fonctionnels les
   * réassignent, et `readonly` casse le typecheck — ce qui a fait échouer la CI le
   * 08/08/2026 sans qu'aucun test local ne bronche.
   */
  static resolveTxt: (host: string) => Promise<string[][]> = (host) => dns.promises.resolveTxt(host)
  static pingServer: (type: ServerType, address: string, port: number) => Promise<NormalizedPing> =
    (type, address, port) =>
      // `detailed` : chez un hébergeur mutualisé, l'appel dédié ramène la MOTD réelle
      // du serveur — sans lui, on lirait celle du proxy et aucun jeton ne pourrait
      // jamais être trouvé (cf. host_providers).
      pingMinecraftServer(type, address, port, INTERACTIVE_PING_TIMEOUT, { detailed: true })

  /** Hôtes sur lesquels on accepte l'enregistrement TXT : domaine racine + adresse exacte. */
  static dnsHostCandidates(server: Server): string[] {
    const hosts = new Set<string>()
    if (server.hostDomain) hosts.add(server.hostDomain)
    if (server.address && !net.isIP(server.address)) hosts.add(server.address)
    return [...hosts]
  }

  /** La vérification DNS est-elle possible pour ce serveur (a-t-il un hôte résoluble) ? */
  static dnsAvailable(server: Server): boolean {
    return this.dnsHostCandidates(server).length > 0
  }

  private static async findClaim(
    serverId: number,
    userId: number
  ): Promise<ServerOwnershipClaim | null> {
    return ServerOwnershipClaim.query()
      .where('server_id', serverId)
      .where('user_id', userId)
      .first()
  }

  /**
   * Vérifie la règle de conflit avant d'ouvrir/rejouer une demande.
   * Retourne un `ClaimOutcome` bloquant, ou null si la voie est libre.
   */
  private static conflict(server: Server, user: User): ClaimOutcome | null {
    if (!server.ownerVerifiedAt) return null
    if (server.userId === user.id) return { status: 'already_owner' }
    return { status: 'already_verified' }
  }

  /**
   * Crée ou rejoue LE dossier (unique par serveur+utilisateur) avec les champs fournis,
   * en repartant toujours d'un état propre (les champs non fournis sont remis à zéro).
   */
  private static async upsertClaim(
    server: Server,
    user: User,
    fields: Partial<ServerOwnershipClaim>
  ): Promise<ServerOwnershipClaim> {
    const base = {
      status: 'pending' as const,
      token: null,
      expiresAt: null,
      evidence: null,
      evidenceUrl: null,
      discordFriendConfirmed: false,
      verifiedAt: null,
      reviewedBy: null,
      reviewNote: null,
      locale: null,
      ...fields,
    }
    const existing = await this.findClaim(server.id, user.id)
    if (existing) {
      existing.merge(base)
      await existing.save()
      return existing
    }
    return ServerOwnershipClaim.create({ serverId: server.id, userId: user.id, ...base })
  }

  /** Un jeton aléatoire assez court pour tenir dans une ligne de MOTD (24 hex). */
  private static generateToken(): string {
    return randomBytes(12).toString('hex')
  }

  private static tokenExpiry(): DateTime {
    return DateTime.now().plus({ days: TOKEN_TTL_DAYS })
  }

  /**
   * Ouvre (ou rejoue) une demande auto-vérifiable (MOTD ou DNS) et renvoie le dossier
   * avec un jeton actif. Réutilise un jeton encore valable pour ne pas invalider une
   * preuve déjà publiée par l'utilisateur.
   */
  private static async startTokenClaim(
    server: Server,
    user: User,
    method: 'motd' | 'dns'
  ): Promise<ClaimOutcome> {
    const blocked = this.conflict(server, user)
    if (blocked) return blocked
    if (method === 'dns' && !this.dnsAvailable(server)) return { status: 'dns_unavailable' }

    // Jeton de la même méthode encore valable : on le réutilise pour ne pas invalider
    // une preuve déjà publiée par l'utilisateur.
    const existing = await this.findClaim(server.id, user.id)
    if (existing?.isReusableFor(method)) return { status: 'ok', claim: existing }

    const claim = await this.upsertClaim(server, user, {
      method,
      token: this.generateToken(),
      expiresAt: this.tokenExpiry(),
    })
    return { status: 'ok', claim }
  }

  static startMotdClaim(server: Server, user: User): Promise<ClaimOutcome> {
    return this.startTokenClaim(server, user, 'motd')
  }

  static startDnsClaim(server: Server, user: User): Promise<ClaimOutcome> {
    return this.startTokenClaim(server, user, 'dns')
  }

  /**
   * Vérifie une demande auto : rejoue les checks, cherche la preuve (TXT ou MOTD selon
   * la méthode), et transfère la propriété si le jeton est trouvé.
   */
  private static async verifyTokenClaim(
    server: Server,
    user: User,
    method: 'motd' | 'dns'
  ): Promise<VerifyOutcome> {
    // Re-vérifie le conflit (course : un autre a pu se faire vérifier entre-temps).
    if (server.ownerVerifiedAt && server.userId !== user.id) return { status: 'already_verified' }

    const claim = await this.findClaim(server.id, user.id)
    if (claim?.method !== method || claim.status !== 'pending' || !claim.token) {
      return { status: 'no_claim' }
    }
    if (!claim.isTokenActive) {
      claim.status = 'expired'
      await claim.save()
      return { status: 'expired' }
    }

    const proof = await this.locateProof(server, method, claim.token)
    if (proof === 'unreachable') return { status: 'unreachable' }
    if (proof === 'missing') return { status: 'not_found_record' }

    await this.transferOwnership(server, user.id, method)
    claim.status = 'verified'
    claim.verifiedAt = DateTime.now()
    await claim.save()
    return { status: 'verified', server }
  }

  static verifyMotdClaim(server: Server, user: User): Promise<VerifyOutcome> {
    return this.verifyTokenClaim(server, user, 'motd')
  }

  static verifyDnsClaim(server: Server, user: User): Promise<VerifyOutcome> {
    return this.verifyTokenClaim(server, user, 'dns')
  }

  /** Soumet (ou remplace) une demande manuelle en attente de revue (admin ou support). */
  static async submitManualClaim(
    server: Server,
    user: User,
    data: { evidence: string; evidenceUrl?: string; discordFriendConfirmed: boolean },
    locale?: string
  ): Promise<ClaimOutcome> {
    const blocked = this.conflict(server, user)
    if (blocked) return blocked

    const claim = await this.upsertClaim(server, user, {
      method: 'manual',
      evidence: data.evidence,
      evidenceUrl: data.evidenceUrl ?? null,
      discordFriendConfirmed: data.discordFriendConfirmed,
      locale: locale ?? null,
    })
    await WebhookService.notifyOwnershipClaim(claim, server, user)
    return { status: 'ok', claim }
  }

  /** Demande courante de l'utilisateur pour ce serveur (null si aucune). */
  static getUserClaim(serverId: number, userId: number): Promise<ServerOwnershipClaim | null> {
    return this.findClaim(serverId, userId)
  }

  /** Demandes manuelles en attente, pour le tableau de bord admin (plus ancienne d'abord). */
  static listPendingManualClaims(): Promise<ServerOwnershipClaim[]> {
    return ServerOwnershipClaim.query()
      .where('method', 'manual')
      .where('status', 'pending')
      .preload('server', (query) => query.apply((scopes) => scopes.withHidden()))
      .preload('user', (query) => query.select('id', 'username', 'email', 'avatarUrl'))
      .orderBy('created_at', 'asc')
  }

  /** Approuve une demande manuelle : transfère la propriété au demandeur. */
  static async approveManualClaim(
    claim: ServerOwnershipClaim,
    reviewer: User,
    note?: string
  ): Promise<ReviewOutcome> {
    const server = await Server.query()
      .apply((scopes) => scopes.withHidden())
      .where('id', claim.serverId)
      .firstOrFail()
    if (server.ownerVerifiedAt && server.userId !== claim.userId) {
      return { status: 'already_verified' }
    }

    await this.transferOwnership(server, claim.userId, 'manual')
    claim.status = 'verified'
    claim.verifiedAt = DateTime.now()
    claim.reviewedBy = reviewer.id
    claim.reviewNote = note ?? null
    await claim.save()
    await this.notifyRequester(claim, server, 'approved')
    return { status: 'ok', server }
  }

  /** Rejette une demande manuelle avec un motif facultatif. */
  static async rejectManualClaim(
    claim: ServerOwnershipClaim,
    reviewer: User,
    note?: string
  ): Promise<void> {
    claim.status = 'rejected'
    claim.reviewedBy = reviewer.id
    claim.reviewNote = note ?? null
    await claim.save()
    const server = await Server.query()
      .apply((scopes) => scopes.withHidden())
      .where('id', claim.serverId)
      .firstOrFail()
    await this.notifyRequester(claim, server, 'rejected')
  }

  private static async notifyRequester(
    claim: ServerOwnershipClaim,
    server: Server,
    decision: ClaimDecision
  ) {
    try {
      const requester = await User.findOrFail(claim.userId)
      await mail.sendLater(
        new OwnershipClaimReviewedNotification(
          requester,
          server,
          decision,
          claim.reviewNote,
          requester.locale ?? claim.locale ?? undefined
        )
      )
    } catch (error) {
      logger.warn(
        { claimId: claim.id, err: (error as Error).message },
        'OWNERSHIP: review email failed'
      )
    }
  }

  /** Passe la propriété du serveur à `userId` et grave la preuve. */
  private static async transferOwnership(
    server: Server,
    userId: number,
    method: OwnershipMethod
  ): Promise<void> {
    server.userId = userId
    server.ownerVerifiedAt = DateTime.now()
    server.ownerVerifiedMethod = method
    await server.save()
  }

  /** Cherche la preuve selon la méthode et renvoie un résultat unifié à trois états. */
  private static locateProof(
    server: Server,
    method: 'motd' | 'dns',
    token: string
  ): Promise<ProofResult> {
    return method === 'dns' ? this.dnsProof(server, token) : this.motdProof(server, token)
  }

  /** Le jeton est-il publié dans un TXT d'un des hôtes acceptés ? */
  private static async dnsProof(server: Server, token: string): Promise<ProofResult> {
    const expected = verificationValue(token)
    for (const host of this.dnsHostCandidates(server)) {
      try {
        const records = await ServerOwnershipService.resolveTxt(host)
        if (txtRecordsContainToken(records, expected)) return 'found'
      } catch {
        // NXDOMAIN / aucun TXT sur cet hôte → on tente le suivant.
      }
    }
    return 'missing'
  }

  /** Le jeton est-il présent dans la MOTD ? 'unreachable' si le ping échoue. */
  private static async motdProof(server: Server, token: string): Promise<ProofResult> {
    try {
      const ping = await ServerOwnershipService.pingServer(server.type, server.address, server.port)
      return textContainsToken(flattenMotd(ping.description), verificationValue(token))
        ? 'found'
        : 'missing'
    } catch {
      return 'unreachable'
    }
  }
}
