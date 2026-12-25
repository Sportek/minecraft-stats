import { SlashCommandBuilder } from 'discord.js'
import { choice, describe, t } from '../i18n/index.js'
import { graphView } from '../views/graph_view.js'
import { noticeView } from '../views/notice_view.js'
import { serverOption, targetServer } from './options.js'
import type { Command } from './types.js'

export const graphCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('graph'), 'graphCommand')
    .addStringOption(serverOption)
    .addStringOption((option) =>
      describe(option.setName('period'), 'periodOption').addChoices(
        choice('periodDay', '24h'),
        choice('periodWeek', '7d'),
        choice('periodMonth', '30d')
      )
    )
    .toJSON(),

  async run(interaction, context) {
    await interaction.deferReply()
    const { links, servers, cards, language } = context
    const { options, guildId } = interaction
    const target = await targetServer(options.getString('name'), guildId, context)
    if ('error' in target) {
      return interaction.editReply(noticeView(links, t(language, target.error)))
    }

    const server = await servers.find(target.serverId)
    const period = options.getString('period') ?? '24h'
    const image = await cards.render({ card: 'graph', id: server.id, period, lang: language })
    return interaction.editReply(graphView(links, language, server, image))
  },
}
