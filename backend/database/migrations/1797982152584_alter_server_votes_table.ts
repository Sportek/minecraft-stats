import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'server_votes'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.timestamp('invalidated_at').nullable()
      table.index(['created_at'], 'server_votes_created_index')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropIndex(['created_at'], 'server_votes_created_index')
      table.dropColumn('invalidated_at')
    })
  }
}
