import { BaseSchema } from '@adonisjs/lucid/schema'

const DEFAULT_PLATFORMS = [
  ['YouTube', '#ff0033', 'video', ['youtube.com', 'youtu.be'], 'https://youtube.com/@name'],
  ['Twitch', '#9146ff', 'video', ['twitch.tv'], 'https://twitch.tv/name'],
  ['Kick', '#53fc18', 'video', ['kick.com'], 'https://kick.com/name'],
  ['TikTok', '#010101', 'video', ['tiktok.com'], 'https://tiktok.com/@name'],
  ['Discord', '#5865f2', 'social', ['discord.gg', 'discord.com'], 'https://discord.gg/invite'],
  ['Instagram', '#e1306c', 'social', ['instagram.com'], 'https://instagram.com/name'],
  ['X', '#000000', 'social', ['x.com', 'twitter.com'], 'https://x.com/name'],
  ['GitHub', '#24292f', 'other', ['github.com'], 'https://github.com/name'],
  ['Shop', '#22c55e', 'other', [], 'https://shop.example.com'],
] as const

export default class extends BaseSchema {
  protected tableName = 'link_platforms'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('name', 40).notNullable().unique()
      table.string('icon_url').nullable()
      table.string('color', 7).notNullable()
      table.string('group', 20).notNullable()
      table.jsonb('domains').notNullable().defaultTo('[]')
      table.string('url_example').nullable()
      table.integer('position').notNullable().defaultTo(0)
      table.boolean('enabled').notNullable().defaultTo(true)
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()
    })

    this.defer(async (db) => {
      const now = new Date()
      await db.table(this.tableName).multiInsert(
        DEFAULT_PLATFORMS.map(([name, color, group, domains, urlExample], position) => ({
          name,
          color,
          group,
          domains: JSON.stringify(domains),
          url_example: urlExample,
          position,
          created_at: now,
          updated_at: now,
        }))
      )
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
