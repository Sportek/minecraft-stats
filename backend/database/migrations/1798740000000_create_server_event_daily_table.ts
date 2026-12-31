import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'server_event_daily'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table
        .integer('server_id')
        .unsigned()
        .notNullable()
        .references('servers.id')
        .onDelete('CASCADE')
      table.date('date').notNullable()
      table.string('type', 16).notNullable()
      table.string('source', 16).notNullable()
      table.integer('count').notNullable().defaultTo(0)
      table.primary(['server_id', 'date', 'type', 'source'])
      table.index(['date'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
