import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import LinkPage from '#models/link_page'

export default class LinkHandle extends BaseModel {
  static selfAssignPrimaryKey = true

  @column({ isPrimary: true })
  declare handle: string

  @column()
  declare linkPageId: number

  @column()
  declare isCurrent: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => LinkPage)
  declare page: BelongsTo<typeof LinkPage>
}
