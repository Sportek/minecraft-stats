import { escapeMarkdown, SlashCommandBuilder } from 'discord.js'
import { describe, t } from '../i18n/index.js'
import { linkRow } from '../messages.js'
import { serverOption, targetServer } from './shared.js'
import type { Command } from './types.js'

export const voteCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('vote'), 'voteCommand')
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

    const { server } = await api.getServer(target.serverId)
    return interaction.editReply({
      content: t(language, 'votePrompt', { name: escapeMarkdown(server.name) }),
      components: [linkRow(config, language, server.id)],
    })
  },
}
