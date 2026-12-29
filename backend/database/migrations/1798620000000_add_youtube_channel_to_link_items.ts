import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('link_items', (table) => {
      table.string('youtube_channel_id', 24).nullable()
    })
  }

  async down() {
    this.schema.alterTable('link_items', (table) => {
      table.dropColumn('youtube_channel_id')
    })
  }
}
