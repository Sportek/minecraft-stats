import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import LinkPlatform from '#models/link_platform'

export default class LinkItem extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare linkBlockId: number

  @column()
  declare position: number

  @column()
  declare linkPlatformId: number | null

  @column()
  declare label: string | null

  @column()
  declare url: string

  @column()
  declare youtubeChannelId: string | null

  @column.dateTime()
  declare archivedAt: DateTime | null

  @belongsTo(() => LinkPlatform)
  declare platform: BelongsTo<typeof LinkPlatform>
}
