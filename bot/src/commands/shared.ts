import type { SlashCommandStringOption } from 'discord.js'
import { describe } from '../i18n/index.js'
import { resolveServerId, searchServers } from '../search.js'
import type { Autocomplete, CommandContext } from './types.js'

export const serverOption = (option: SlashCommandStringOption) =>
  describe(option.setName('name'), 'serverNameOption').setAutocomplete(true)

export const autocompleteServer: Autocomplete = async (interaction, api) => {
  const matches = searchServers(await api.listServers(), interaction.options.getFocused())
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
  { api, store }: CommandContext
): Promise<{ serverId: number } | { error: 'noServer' | 'unknownServer' }> {
  if (input === null) {
    const { serverId } = await store.settings(guildId)
    return serverId === null ? { error: 'noServer' } : { serverId }
  }
  const serverId = resolveServerId(await api.listServers(), input)
  return serverId === null ? { error: 'unknownServer' } : { serverId }
}
