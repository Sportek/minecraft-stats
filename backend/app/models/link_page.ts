import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import LinkBlock from '#models/link_block'
import LinkHandle from '#models/link_handle'
import LinkPageReport from '#models/link_page_report'
import User from '#models/user'
import type { LinkPageTheme } from '../constants/link_page.js'
import type { SupportedLocale } from '../constants/locales.js'

export default class LinkPage extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number

  @column()
  declare displayName: string

  @column()
  declare bio: string | null

  @column()
  declare avatarUrl: string | null

  @column()
  declare locale: SupportedLocale

  @column()
  declare theme: LinkPageTheme

  @column()
  declare accentColor: string | null

  @column()
  declare listedInDirectory: boolean

  @column.dateTime()
  declare publishedAt: DateTime | null

  @column.dateTime()
  declare suspendedAt: DateTime | null

  @column.dateTime()
  declare featuredAt: DateTime | null

  @column()
  declare featuredBy: number | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @hasMany(() => LinkHandle)
  declare handles: HasMany<typeof LinkHandle>

  @hasMany(() => LinkBlock)
  declare blocks: HasMany<typeof LinkBlock>

  @hasMany(() => LinkPageReport)
  declare reports: HasMany<typeof LinkPageReport>
}
