import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'link_pages'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.timestamp('featured_at', { useTz: true }).nullable()
      table.integer('featured_by').unsigned().nullable().references('users.id').onDelete('SET NULL')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('featured_at')
      table.dropColumn('featured_by')
    })
  }
}
