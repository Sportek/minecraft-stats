import { SlashCommandBuilder } from 'discord.js'
import { describe, t } from '../i18n/index.js'
import { serverMessage } from '../messages.js'
import { serverOption, targetServer } from './shared.js'
import type { Command } from './types.js'

export const serverCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('server'), 'serverCommand')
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
