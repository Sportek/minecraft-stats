export const SCHEMA = `
  CREATE SCHEMA IF NOT EXISTS discord_bot;
  CREATE TABLE IF NOT EXISTS discord_bot.guild_settings (
    guild_id TEXT PRIMARY KEY,
    language TEXT,
    server_id INTEGER
  );
  ALTER TABLE discord_bot.guild_settings
    ADD COLUMN IF NOT EXISTS force_language BOOLEAN NOT NULL DEFAULT false;
  CREATE TABLE IF NOT EXISTS discord_bot.status_panels (
    message_id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    server_id INTEGER NOT NULL
  );
`
