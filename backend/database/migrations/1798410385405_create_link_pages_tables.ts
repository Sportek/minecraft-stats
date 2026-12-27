import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('link_pages', (table) => {
      table.increments('id')
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('users.id')
        .onDelete('CASCADE')
      table.string('display_name', 60).notNullable()
      table.string('bio', 300).nullable()
      table.string('avatar_url').nullable()
      table.string('locale', 2).notNullable()
      table.string('theme', 10).notNullable().defaultTo('auto')
      table.string('accent_color', 7).nullable()
      table.boolean('listed_in_directory').notNullable().defaultTo(true)
      table.timestamp('published_at', { useTz: true }).nullable()
      table.timestamp('suspended_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()
    })

    this.schema.createTable('link_handles', (table) => {
      table.string('handle', 30).primary()
      table
        .integer('link_page_id')
        .unsigned()
        .notNullable()
        .references('link_pages.id')
        .onDelete('CASCADE')
      table.boolean('is_current').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.index('link_page_id')
    })
    this.schema.raw(
      'CREATE UNIQUE INDEX link_handles_current_unique ON link_handles (link_page_id) WHERE is_current'
    )

    this.schema.createTable('link_blocks', (table) => {
      table.increments('id')
      table
        .integer('link_page_id')
        .unsigned()
        .notNullable()
        .references('link_pages.id')
        .onDelete('CASCADE')
      table.string('type', 10).notNullable()
      table.integer('position').notNullable()
      table.string('title', 80).nullable()
      table.string('description', 200).nullable()
      table.string('image_url').nullable()
      table.integer('server_id').unsigned().nullable().references('servers.id').onDelete('SET NULL')
      table.boolean('visible').notNullable().defaultTo(true)
      table.boolean('highlighted').notNullable().defaultTo(false)
      table.string('badge', 20).nullable()
      table.timestamp('archived_at', { useTz: true }).nullable()
      table.index('link_page_id')
      table.index('server_id')
    })

    this.schema.createTable('link_items', (table) => {
      table.increments('id')
      table
        .integer('link_block_id')
        .unsigned()
        .notNullable()
        .references('link_blocks.id')
        .onDelete('CASCADE')
      table.integer('position').notNullable()
      table
        .integer('link_platform_id')
        .unsigned()
        .nullable()
        .references('link_platforms.id')
        .onDelete('SET NULL')
      table.string('label', 60).nullable()
      table.string('url', 2048).notNullable()
      table.timestamp('archived_at', { useTz: true }).nullable()
      table.index('link_block_id')
      table.index('link_platform_id')
    })
  }

  async down() {
    this.schema.dropTable('link_items')
    this.schema.dropTable('link_blocks')
    this.schema.dropTable('link_handles')
    this.schema.dropTable('link_pages')
  }
}
