import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'server_vote_rewards'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('server_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('servers.id')
        .onDelete('CASCADE')
      table.integer('user_id').unsigned().notNullable().references('users.id').onDelete('CASCADE')

      table.string('webhook_url', 500).nullable()
      table.text('webhook_secret').nullable()
      table.timestamp('webhook_last_sent_at', { useTz: true }).nullable()
      table.string('webhook_last_error', 50).nullable()

      table.string('votifier_host', 253).nullable()
      table.integer('votifier_port').nullable()
      table.text('votifier_token').nullable()
      table.timestamp('votifier_last_sent_at', { useTz: true }).nullable()
      table.string('votifier_last_error', 50).nullable()

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
