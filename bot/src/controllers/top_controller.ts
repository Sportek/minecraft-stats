import { SlashCommandBuilder } from 'discord.js'
import { choice, describe } from '../i18n/index.js'
import type { ServerType, TopSort } from '../models/server.js'
import { rankingView } from '../views/ranking_view.js'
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

  async run(interaction, { links, servers, cards, language }) {
    await interaction.deferReply()
    const sort = (interaction.options.getString('sort') ?? 'players') as TopSort
    const edition = interaction.options.getString('edition') as ServerType | null
    const rows = await servers.ranking(sort, edition)
    const image = rows.length
      ? await cards.render({ card: 'top', sort, lang: language, ...(edition && { type: edition }) })
      : null
    return interaction.editReply(rankingView(links, language, sort, rows, image))
  },
}
