import { escapeMarkdown, MessageFlags, SlashCommandBuilder } from 'discord.js'
import { describe, t, type MessageKey } from '../i18n/index.js'
import { MAX_REMINDERS_PER_USER } from '../services/reminder_service.js'
import { noticeView } from '../views/notice_view.js'
import { serverOption, targetServer } from './options.js'
import type { Command } from './types.js'

const USERNAME = /^\.?[\w ]{3,16}$/

export const remindCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('remind'), 'remindCommand')
    .addSubcommand((subcommand) =>
      describe(subcommand.setName('on'), 'remindOnCommand')
        .addStringOption((option) =>
          describe(option.setName('username'), 'usernameOption').setRequired(true)
        )
        .addStringOption(serverOption)
    )
    .addSubcommand((subcommand) => describe(subcommand.setName('off'), 'remindOffCommand'))
    .toJSON(),

  async run(interaction, context) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral })
    const { links, servers, reminders, language } = context
    const { user, guildId, options } = interaction
    const reply = (key: MessageKey, values?: Record<string, string | number>) =>
      interaction.editReply(noticeView(links, t(language, key, values)))

    if (options.getSubcommand() === 'off') {
      return reply('remindersRemoved', { count: await reminders.removeAll(user.id) })
    }

    const username = options.getString('username', true).trim()
    if (!USERNAME.test(username)) return reply('invalidUsername')
    const target = await targetServer(options.getString('name'), guildId, context)
    if ('error' in target) return reply(target.error)
    if (await reminders.isFull(user.id, target.serverId)) {
      return reply('reminderLimit', { max: MAX_REMINDERS_PER_USER })
    }

    const server = await servers.find(target.serverId)
    await reminders.subscribe({ userId: user.id, serverId: server.id, username, language })
    return reply('reminderSaved', {
      username: escapeMarkdown(username),
      name: escapeMarkdown(server.name),
    })
  },
}
