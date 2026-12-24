import { SlashCommandBuilder } from 'discord.js'
import { describe, t } from '../i18n/index.js'
import { noticeView } from '../views/notice_view.js'
import { serverView } from '../views/server_view.js'
import { serverOption, targetServer } from './options.js'
import type { Command } from './types.js'

export const serverCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('server'), 'serverCommand')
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

    const overview = await servers.overview(target.serverId)
    const image = await cards.render({ card: 'server', id: target.serverId, lang: language })
    return interaction.editReply(serverView(links, language, overview, image))
  },
}
