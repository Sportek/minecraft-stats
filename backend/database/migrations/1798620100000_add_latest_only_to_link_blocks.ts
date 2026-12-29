import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('link_blocks', (table) => {
      table.boolean('latest_only').notNullable().defaultTo(false)
    })
  }

  async down() {
    this.schema.alterTable('link_blocks', (table) => {
      table.dropColumn('latest_only')
    })
  }
}
