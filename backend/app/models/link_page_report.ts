import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import LinkPage from '#models/link_page'
import type { LinkReportReason, LinkReportStatus } from '../constants/link_report.js'

export default class LinkPageReport extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare linkPageId: number

  @column()
  declare reason: LinkReportReason

  @column()
  declare details: string | null

  @column()
  declare status: LinkReportStatus

  @column()
  declare resolvedBy: number | null

  @column.dateTime()
  declare resolvedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => LinkPage)
  declare page: BelongsTo<typeof LinkPage>
}
