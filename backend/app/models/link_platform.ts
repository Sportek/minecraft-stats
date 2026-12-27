import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { LinkPlatformGroup } from '../constants/link_page.js'

export default class LinkPlatform extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare iconUrl: string | null

  @column()
  declare color: string

  @column()
  declare group: LinkPlatformGroup

  // pg would encode a bare array as a Postgres literal, which jsonb rejects.
  @column({ prepare: (value: string[]) => JSON.stringify(value) })
  declare domains: string[]

  @column()
  declare urlExample: string | null

  @column()
  declare position: number

  @column()
  declare enabled: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
