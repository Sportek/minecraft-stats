import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'link_page_reports'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('link_page_id')
        .unsigned()
        .notNullable()
        .references('link_pages.id')
        .onDelete('CASCADE')
      table.string('reason', 30).notNullable()
      table.text('details').nullable()
      table.string('status', 10).notNullable().defaultTo('open')
      table.integer('resolved_by').unsigned().nullable().references('users.id').onDelete('SET NULL')
      table.timestamp('resolved_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()

      table.index(['link_page_id', 'status'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
