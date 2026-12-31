import { SlashCommandBuilder, type AutocompleteInteraction } from 'discord.js'
import { categoryLabel } from '../i18n/categories.js'
import { describe, toLanguage } from '../i18n/index.js'
import type { ServerType } from '../models/server.js'
import { searchView } from '../views/search_view.js'
import type { AppContext, Autocomplete, Command } from './types.js'

const MAX_CHOICES = 25

const categoryOptions = async (
  interaction: AutocompleteInteraction<'cached'>,
  { servers, guilds }: AppContext
) => {
  const language = await guilds
    .replyLanguage(interaction.guildId, interaction.locale)
    .catch(() => toLanguage(interaction.locale))
  const categories = await servers.categories()
  return categories.map(({ id, name }) => ({ id, name: categoryLabel(language, name) }))
}

const autocomplete: Autocomplete = async (interaction, context) => {
  const { name, value } = interaction.options.getFocused(true)
  const options =
    name === 'category'
      ? await categoryOptions(interaction, context)
      : await context.servers.languages()
  const needle = value.toLowerCase()

  await interaction.respond(
    options
      .filter((option) => option.name.toLowerCase().includes(needle))
      .slice(0, MAX_CHOICES)
      .map((option) => ({ name: option.name, value: String(option.id) }))
  )
}

export const searchCommand: Command = {
  autocomplete,
  data: describe(new SlashCommandBuilder().setName('search'), 'searchCommand')
    .addStringOption((option) => describe(option.setName('query'), 'queryOption'))
    .addStringOption((option) =>
      describe(option.setName('category'), 'categoryOption').setAutocomplete(true)
    )
    .addStringOption((option) =>
      describe(option.setName('language'), 'serverLanguageOption').setAutocomplete(true)
    )
    .addStringOption((option) => describe(option.setName('version'), 'versionOption'))
    .addStringOption((option) =>
      describe(option.setName('edition'), 'editionOption').addChoices(
        { name: 'Java', value: 'java' },
        { name: 'Bedrock', value: 'bedrock' }
      )
    )
    .toJSON(),

  async run(interaction, { links, servers, language }) {
    await interaction.deferReply()
    const { options } = interaction
    const rows = await servers.matching({
      query: options.getString('query') ?? undefined,
      version: options.getString('version') ?? undefined,
      // Free text typed without picking a choice is not an id, and is ignored.
      categoryId: Number(options.getString('category')) || undefined,
      languageId: Number(options.getString('language')) || undefined,
      type: (options.getString('edition') as ServerType | null) ?? undefined,
    })
    return interaction.editReply(searchView(links, language, rows))
  },
}
