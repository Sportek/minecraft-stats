import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.boolean('has_password').notNullable().defaultTo(true)
    })

    // Accounts created through OAuth only got a random password nobody knows.
    this.defer(async (db) => {
      await db.from(this.tableName).whereNotNull('provider').update({ has_password: false })
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('has_password')
    })
  }
}
