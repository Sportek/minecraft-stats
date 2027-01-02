import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import LinkItem from '#models/link_item'
import Server from '#models/server'
import type { LinkBlockType } from '../constants/link_page.js'

export default class LinkBlock extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare linkPageId: number

  @column()
  declare type: LinkBlockType

  @column()
  declare position: number

  @column()
  declare title: string | null

  @column()
  declare description: string | null

  @column()
  declare imageUrl: string | null

  @column()
  declare serverId: number | null

  @column()
  declare visible: boolean

  @column()
  declare highlighted: boolean

  @column()
  declare badge: string | null

  @column()
  declare latestOnly: boolean

  @column()
  declare compact: boolean

  @column.dateTime()
  declare archivedAt: DateTime | null

  @belongsTo(() => Server)
  declare server: BelongsTo<typeof Server>

  @hasMany(() => LinkItem)
  declare items: HasMany<typeof LinkItem>
}
