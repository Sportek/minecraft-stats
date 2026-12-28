import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('link_page_daily', (table) => {
      table
        .integer('link_page_id')
        .unsigned()
        .notNullable()
        .references('link_pages.id')
        .onDelete('CASCADE')
      table.date('date').notNullable()
      table.string('dimension', 10).notNullable()
      table.string('value', 40).notNullable()
      table.integer('views').notNullable().defaultTo(0)
      table.integer('clicks').notNullable().defaultTo(0)
      table.primary(['link_page_id', 'date', 'dimension', 'value'])
    })

    this.schema.createTable('link_click_daily', (table) => {
      table
        .integer('link_block_id')
        .unsigned()
        .notNullable()
        .references('link_blocks.id')
        .onDelete('CASCADE')
      // 0 stands for the block's own buttons (a server card has no item).
      table.integer('link_item_id').notNullable()
      table.date('date').notNullable()
      table.string('source', 40).notNullable()
      table.integer('clicks').notNullable().defaultTo(0)
      table.primary(['link_block_id', 'link_item_id', 'date', 'source'])
    })
  }

  async down() {
    this.schema.dropTable('link_click_daily')
    this.schema.dropTable('link_page_daily')
  }
}
