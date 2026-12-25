import { MessageFlags, SlashCommandBuilder } from 'discord.js'
import { describe } from '../i18n/index.js'
import { accountView } from '../views/account_view.js'
import type { Command } from './types.js'

export const accountCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('account'), 'accountCommand').toJSON(),

  async run(interaction, { links, servers, language }) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral })
    const account = await servers.account(interaction.user.id)
    return interaction.editReply(accountView(links, language, account))
  },
}
