import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('password').nullable().alter()
    })

    // Accounts created through OAuth only got a random password nobody knows.
    this.defer(async (db) => {
      await db.from(this.tableName).whereNotNull('provider').update({ password: null })
    })
  }

  async down() {
    this.defer(async (db) => {
      await db.from(this.tableName).whereNull('password').update({ password: '' })
      await db.rawQuery('ALTER TABLE users ALTER COLUMN password SET NOT NULL')
    })
  }
}
