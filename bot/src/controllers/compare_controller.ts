import { SlashCommandBuilder, type SlashCommandStringOption } from 'discord.js'
import { describe, t } from '../i18n/index.js'
import { compareView } from '../views/compare_view.js'
import { noticeView } from '../views/notice_view.js'
import { targetServer } from './options.js'
import type { Command } from './types.js'

const compared = (name: string) => (option: SlashCommandStringOption) =>
  describe(option.setName(name), 'serverNameOption').setRequired(true).setAutocomplete(true)

export const compareCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('compare'), 'compareCommand')
    .addStringOption(compared('first'))
    .addStringOption(compared('second'))
    .toJSON(),

  async run(interaction, context) {
    await interaction.deferReply()
    const { links, servers, cards, language } = context
    const [first, second] = await Promise.all(
      ['first', 'second'].map((name) =>
        targetServer(interaction.options.getString(name, true), interaction.guildId, context)
      )
    )
    if ('error' in first || 'error' in second) {
      return interaction.editReply(noticeView(links, t(language, 'unknownServer')))
    }

    const overviews = await Promise.all(
      [first, second].map(({ serverId }) => servers.overview(serverId))
    )
    const image = await cards.render({
      card: 'compare',
      id: first.serverId,
      other: second.serverId,
      lang: language,
    })
    return interaction.editReply(compareView(links, language, overviews, image))
  },
}
