import { SlashCommandBuilder } from 'discord.js'
import { t } from '../i18n.js'
import { serverMessage } from '../messages.js'
import { serverOption, targetServer } from './shared.js'
import type { Command } from './types.js'

export const serverCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('server')
    .setDescription('Show the stats of a Minecraft server')
    .setDescriptionLocalizations({
      'fr': 'Afficher les stats d’un serveur Minecraft',
      'es-ES': 'Ver las estadísticas de un servidor de Minecraft',
    })
    .addStringOption(serverOption)
    .toJSON(),

  async run(interaction, context) {
    await interaction.deferReply()
    const { api, config, language } = context
    const target = await targetServer(
      interaction.options.getString('name'),
      interaction.guildId,
      context
    )
    if ('error' in target) return interaction.editReply(t(language, target.error))

    const [details, monthlyVotes] = await Promise.all([
      api.getServer(target.serverId),
      api.getMonthlyVotes(target.serverId),
    ])
    return interaction.editReply(serverMessage(config, language, details, monthlyVotes))
  },
}
