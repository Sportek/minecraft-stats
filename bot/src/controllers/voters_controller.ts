import { SlashCommandBuilder } from 'discord.js'
import { describe, t } from '../i18n/index.js'
import { noticeView } from '../views/notice_view.js'
import { votersView } from '../views/voters_view.js'
import { serverOption, targetServer } from './options.js'
import type { Command } from './types.js'

export const votersCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('voters'), 'votersCommand')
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
    const voters = await servers.topVoters(server.id)
    const image = voters.length
      ? await cards.render({ card: 'voters', id: server.id, lang: language })
      : null
    return interaction.editReply(votersView(links, language, server, voters, image))
  },
}
