import { MessageFlags, type Interaction } from 'discord.js'
import type { StatsApi } from './api.js'
import { commands } from './commands/index.js'
import { autocompleteServer } from './commands/shared.js'
import type { CommandContext } from './commands/types.js'
import { t, toLanguage } from './i18n/index.js'

export async function handleInteraction(
  interaction: Interaction,
  context: Omit<CommandContext, 'language'>
) {
  if (!interaction.inCachedGuild()) return
  if (interaction.isAutocomplete()) return suggestServers(interaction, context.api)
  if (!interaction.isChatInputCommand()) return

  const command = commands.find(({ data }) => data.name === interaction.commandName)
  if (!command) return

  const language = toLanguage(interaction.locale)
  try {
    await command.run(interaction, { ...context, language })
  } catch (error) {
    console.error(`/${interaction.commandName} failed:`, error)
    const reply = { content: t(language, 'error'), flags: MessageFlags.Ephemeral } as const
    await (interaction.deferred || interaction.replied
      ? interaction.followUp(reply)
      : interaction.reply(reply))
  }
}

async function suggestServers(
  interaction: Parameters<typeof autocompleteServer>[0],
  api: StatsApi
) {
  try {
    await autocompleteServer(interaction, api)
  } catch (error) {
    console.warn('Autocomplete failed:', error)
  }
}
