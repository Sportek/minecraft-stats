import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'server_ownership_claims'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.boolean('discord_friend_confirmed').notNullable().defaultTo(false)
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('discord_friend_confirmed')
    })
  }
}
