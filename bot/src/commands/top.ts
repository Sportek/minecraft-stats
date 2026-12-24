import { SlashCommandBuilder } from 'discord.js'
import type { ServerType, TopSort } from '../api.js'
import { choice, describe } from '../i18n/index.js'
import { topMessage } from '../messages.js'
import type { Command } from './types.js'

export const topCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('top'), 'topCommand')
    .addStringOption((option) =>
      describe(option.setName('sort'), 'sortOption').addChoices(
        choice('sortPlayers', 'players'),
        choice('sortTrending', 'trending'),
        choice('sortRecords', 'peak'),
        choice('sortNewest', 'newest'),
        choice('sortVotes', 'votes')
      )
    )
    .addStringOption((option) =>
      describe(option.setName('edition'), 'editionOption').addChoices(
        { name: 'Java', value: 'java' },
        { name: 'Bedrock', value: 'bedrock' }
      )
    )
    .toJSON(),

  async run(interaction, { api, config, language }) {
    await interaction.deferReply()
    const sort = (interaction.options.getString('sort') ?? 'players') as TopSort
    const edition = interaction.options.getString('edition') as ServerType | null
    return interaction.editReply(
      topMessage(config, language, sort, await api.getTop(sort, edition))
    )
  },
}
