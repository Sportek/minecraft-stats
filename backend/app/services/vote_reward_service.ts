import type Server from '#models/server'
import ServerVoteReward from '#models/server_vote_reward'
import { postJson, sendVotifierVote } from '#services/reward_transport'
import { resolvePublicAddress } from '#utils/public_network'
import logger from '@adonisjs/core/services/logger'
import { createHmac, randomBytes } from 'node:crypto'
import { DateTime } from 'luxon'

export interface RewardedVote {
  id: number | null
  username: string
  uuid: string | null
}

export interface RewardSettings {
  webhookUrl: string | null
  votifierHost: string | null
  votifierPort: number | null
  votifierToken?: string
  regenerateSecret?: boolean
}

export default class VoteRewardService {
  // Remplaçables dans les tests : un récepteur local est refusé par la protection SSRF.
  static resolve = resolvePublicAddress
  static post = postJson

  /** Réglages du propriétaire actuel : ceux d'un ancien propriétaire sont ignorés. */
  static async find(server: Server): Promise<ServerVoteReward | null> {
    if (server.userId === null || server.ownerVerifiedAt === null) return null
    return ServerVoteReward.query()
      .where('server_id', server.id)
      .where('user_id', server.userId)
      .first()
  }

  static present(reward: ServerVoteReward | null) {
    return {
      webhook: reward?.webhookUrl
        ? {
            url: reward.webhookUrl,
            lastSentAt: reward.webhookLastSentAt?.toISO() ?? null,
            lastError: reward.webhookLastError,
          }
        : null,
      votifier: reward?.votifierHost
        ? {
            host: reward.votifierHost,
            port: reward.votifierPort,
            lastSentAt: reward.votifierLastSentAt?.toISO() ?? null,
            lastError: reward.votifierLastError,
          }
        : null,
    }
  }

  /**
   * Remplace les réglages. `newSecret` n'est renvoyé qu'à la création ou à la
   * régénération du secret du webhook : il n'est plus jamais affiché ensuite.
   */
  static async save(server: Server, settings: RewardSettings) {
    const current = await this.find(server)
    const token = settings.votifierToken ?? current?.votifierToken ?? null
    if (settings.votifierHost && !token) return { ok: false as const }

    const keptSecret = settings.regenerateSecret ? null : (current?.webhookSecret ?? null)
    const newSecret = settings.webhookUrl && !keptSecret ? randomBytes(32).toString('hex') : null

    const reward = await ServerVoteReward.updateOrCreate(
      { serverId: server.id },
      {
        userId: server.userId!,
        webhookUrl: settings.webhookUrl,
        webhookSecret: settings.webhookUrl ? (newSecret ?? keptSecret) : null,
        webhookLastSentAt: null,
        webhookLastError: null,
        votifierHost: settings.votifierHost,
        votifierPort: settings.votifierHost ? (settings.votifierPort ?? 8192) : null,
        votifierToken: settings.votifierHost ? token : null,
        votifierLastSentAt: null,
        votifierLastError: null,
      }
    )

    return { ok: true as const, reward, newSecret }
  }

  /** Prévient le serveur d'un vote. Ne lève jamais : le vote est déjà enregistré. */
  static async dispatch(server: Server, vote: RewardedVote): Promise<void> {
    try {
      const reward = await this.find(server)
      if (reward) await this.deliver(reward, vote)
    } catch (error) {
      logger.warn(
        { serverId: server.id, err: (error as Error).message },
        'VOTE REWARD: dispatch failed'
      )
    }
  }

  static async deliver(reward: ServerVoteReward, vote: RewardedVote) {
    const now = DateTime.now()

    await Promise.all([
      reward.webhookUrl &&
        this.sendWebhook(reward, vote, now).then((error) =>
          reward.merge({ webhookLastSentAt: now, webhookLastError: error })
        ),
      reward.votifierHost &&
        this.sendVotifier(reward, vote, now).then((error) =>
          reward.merge({ votifierLastSentAt: now, votifierLastError: error })
        ),
    ])
    await reward.save()
  }

  static signature(secret: string, timestamp: string, body: string): string {
    return `sha256=${createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`
  }

  /** Renvoie un code d'erreur, ou `null` si le récepteur a répondu 2xx. */
  private static async sendWebhook(reward: ServerVoteReward, vote: RewardedVote, at: DateTime) {
    const url = new URL(reward.webhookUrl!)
    const timestamp = String(at.toUnixInteger())
    const body = JSON.stringify({
      event: 'vote',
      serverId: reward.serverId,
      voteId: vote.id,
      username: vote.username,
      uuid: vote.uuid,
      votedAt: at.toISO(),
    })

    try {
      const address = await this.resolve(url.hostname.replace(/^\[|\]$/g, ''))
      if (!address) return 'blocked_address'

      const status = await this.post(url, address, body, {
        'X-MinecraftStats-Timestamp': timestamp,
        'X-MinecraftStats-Signature': this.signature(reward.webhookSecret!, timestamp, body),
      })
      return status >= 200 && status < 300 ? null : `http_${status}`
    } catch {
      return 'unreachable'
    }
  }

  private static async sendVotifier(reward: ServerVoteReward, vote: RewardedVote, at: DateTime) {
    try {
      const address = await this.resolve(reward.votifierHost!)
      if (!address) return 'blocked_address'

      const result = await sendVotifierVote(
        { address, port: reward.votifierPort!, token: reward.votifierToken! },
        {
          serviceName: 'MinecraftStats',
          username: vote.username,
          // Le champ est exigé par le protocole ; l'IP du votant n'est pas transmise.
          address: '0.0.0.0',
          timestamp: at.toMillis(),
        }
      )
      return result === 'ok' ? null : result
    } catch {
      return 'unreachable'
    }
  }
}
