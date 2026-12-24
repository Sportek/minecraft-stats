import { MessageFlags, type Interaction } from 'discord.js'
import { commands } from '../controllers/index.js'
import { autocompleteServer } from '../controllers/options.js'
import type { AppContext } from '../controllers/types.js'
import { t, toLanguage } from '../i18n/index.js'
import { noticeView } from '../views/notice_view.js'

export async function handleInteraction(interaction: Interaction, context: AppContext) {
  if (!interaction.inCachedGuild()) return
  if (interaction.isAutocomplete()) {
    return autocompleteServer(interaction, context).catch((error) =>
      console.warn('Autocomplete failed:', error)
    )
  }
  if (!interaction.isChatInputCommand()) return

  const command = commands.find(({ data }) => data.name === interaction.commandName)
  if (!command) return

  // What /setup language chose for this Discord wins over the member's own locale.
  const language = await context.guilds
    .language(interaction.guildId)
    .catch(() => toLanguage(interaction.locale))
  try {
    await command.run(interaction, { ...context, language })
  } catch (error) {
    console.error(`/${interaction.commandName} failed:`, error)
    const { flags, components } = noticeView(context.links, t(language, 'error'))
    const reply = { components, flags: flags | MessageFlags.Ephemeral }
    await (interaction.deferred || interaction.replied
      ? interaction.followUp(reply)
      : interaction.reply(reply))
  }
}
