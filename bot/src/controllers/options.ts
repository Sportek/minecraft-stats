import type { SlashCommandStringOption } from 'discord.js'
import { describe } from '../i18n/index.js'
import type { Autocomplete, CommandContext } from './types.js'

export const serverOption = (option: SlashCommandStringOption) =>
  describe(option.setName('name'), 'serverNameOption').setAutocomplete(true)

export const autocompleteServer: Autocomplete = async (interaction, { servers }) => {
  const matches = await servers.search(interaction.options.getFocused())
  await interaction.respond(
    matches.map((server) => ({
      name: `${server.name} · ${server.address}`.slice(0, 100),
      value: String(server.id),
    }))
  )
}

export async function targetServer(
  input: string | null,
  guildId: string,
  { guilds, servers }: CommandContext
): Promise<{ serverId: number } | { error: 'noServer' | 'unknownServer' }> {
  if (input === null) {
    const serverId = await guilds.defaultServerId(guildId)
    return serverId === null ? { error: 'noServer' } : { serverId }
  }
  const serverId = await servers.resolveId(input)
  return serverId === null ? { error: 'unknownServer' } : { serverId }
}
