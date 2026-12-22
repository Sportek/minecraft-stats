import { ServerVoteRewardSchema } from '#database/schema'
import encryption from '@adonisjs/core/services/encryption'
import { column } from '@adonisjs/lucid/orm'

const encrypted = {
  serializeAs: null,
  prepare: (value: string | null) => value && encryption.encrypt(value),
  consume: (value: string | null) => value && encryption.decrypt<string>(value),
}

export default class ServerVoteReward extends ServerVoteRewardSchema {
  @column(encrypted)
  declare webhookSecret: string | null

  @column(encrypted)
  declare votifierToken: string | null
}
