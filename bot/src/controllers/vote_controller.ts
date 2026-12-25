import { SlashCommandBuilder } from 'discord.js'
import { describe, t } from '../i18n/index.js'
import { noticeView } from '../views/notice_view.js'
import { voteView } from '../views/vote_view.js'
import { serverOption, targetServer } from './options.js'
import type { Command } from './types.js'

export const voteCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('vote'), 'voteCommand')
    .addStringOption(serverOption)
    .toJSON(),

  async run(interaction, context) {
    await interaction.deferReply()
    const { links, servers, cards, language } = context
    const target = await targetServer(
      interaction.options.getString('name'),
      interaction.guildId,
      context
    )
    if ('error' in target) {
      return interaction.editReply(noticeView(links, t(language, target.error)))
    }

    const server = await servers.find(target.serverId)
    const image = await cards.render({ card: 'vote', id: server.id, lang: language })
    return interaction.editReply(voteView(links, language, server, image))
  },
}
