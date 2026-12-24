import { SlashCommandBuilder } from 'discord.js'
import type { ServerType, TopSort } from '../api.js'
import { topMessage } from '../messages.js'
import type { Command } from './types.js'

export const topCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('top')
    .setDescription('Minecraft server rankings')
    .setDescriptionLocalizations({
      'fr': 'Classement des serveurs Minecraft',
      'es-ES': 'Clasificación de servidores de Minecraft',
    })
    .addStringOption((option) =>
      option
        .setName('sort')
        .setDescription('Ranking criterion')
        .setDescriptionLocalizations({ 'fr': 'Critère de classement', 'es-ES': 'Criterio' })
        .addChoices(
          { name: 'Players online', value: 'players', name_localizations: { 'fr': 'Joueurs en ligne', 'es-ES': 'Jugadores en línea' } },
          { name: 'Trending', value: 'trending', name_localizations: { 'fr': 'En progression', 'es-ES': 'En alza' } },
          { name: 'Records', value: 'peak', name_localizations: { 'fr': 'Records', 'es-ES': 'Récords' } },
          { name: 'Newest', value: 'newest', name_localizations: { 'fr': 'Nouveaux', 'es-ES': 'Nuevos' } },
          { name: 'Votes', value: 'votes' }
        )
    )
    .addStringOption((option) =>
      option
        .setName('edition')
        .setDescription('Java or Bedrock')
        .addChoices({ name: 'Java', value: 'java' }, { name: 'Bedrock', value: 'bedrock' })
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
