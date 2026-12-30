import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'advertisements'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.boolean('show_on_rankings').notNullable().defaultTo(false)
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('show_on_rankings')
    })
  }
}
