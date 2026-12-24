import {
  ChannelType,
  escapeMarkdown,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from 'discord.js'
import { describe, LANGUAGES, t, type Language, type MessageKey } from '../i18n/index.js'
import { MAX_PANELS_PER_GUILD } from '../services/panel_service.js'
import { noticeView } from '../views/notice_view.js'
import { serverView } from '../views/server_view.js'
import { serverOption, targetServer } from './options.js'
import type { Command, CommandContext } from './types.js'

const PANEL_PERMISSIONS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks,
  PermissionFlagsBits.AttachFiles,
]

type Handler = (
  interaction: ChatInputCommandInteraction<'cached'>,
  context: CommandContext
) => Promise<unknown>

function reply(
  interaction: ChatInputCommandInteraction,
  { links, language }: CommandContext,
  key: MessageKey,
  values?: Record<string, string | number>
) {
  return interaction.editReply(noticeView(links, t(language, key, values)))
}

const setServer: Handler = async (interaction, context) => {
  const target = await targetServer(
    interaction.options.getString('name', true),
    interaction.guildId,
    context
  )
  if ('error' in target) return reply(interaction, context, target.error)

  const server = await context.servers.find(target.serverId)
  await context.guilds.setDefaultServer(interaction.guildId, server.id)
  return reply(interaction, context, 'serverSaved', { name: escapeMarkdown(server.name) })
}

const createPanel: Handler = async (interaction, context) => {
  const { links, guilds, servers, panels, cards } = context
  const { guildId } = interaction
  const target = await targetServer(interaction.options.getString('name'), guildId, context)
  if ('error' in target) return reply(interaction, context, target.error)
  if (await panels.isFull(guildId)) {
    return reply(interaction, context, 'panelLimit', { max: MAX_PANELS_PER_GUILD })
  }

  const channel = interaction.options.getChannel('channel', true, [
    ChannelType.GuildText,
    ChannelType.GuildAnnouncement,
  ])
  const me = await interaction.guild.members.fetchMe()
  if (!channel.permissionsFor(me).has(PANEL_PERMISSIONS)) {
    return reply(interaction, context, 'missingPermissions', { channel: `${channel}` })
  }

  const overview = await servers.overview(target.serverId)
  const language = await guilds.language(guildId)
  const image = await cards.render({ card: 'server', id: target.serverId, lang: language })
  const message = await channel.send(serverView(links, language, overview, image))
  await panels.add({ guildId, channelId: channel.id, messageId: message.id, serverId: target.serverId })
  return reply(interaction, context, 'panelCreated', { channel: `${channel}` })
}

const removePanels: Handler = async (interaction, context) => {
  const count = await context.panels.removeAll(interaction.guildId)
  return reply(interaction, context, 'panelRemoved', { count })
}

const setLanguage: Handler = async (interaction, context) => {
  const { guildId, locale, options } = interaction
  const language = options.getString('language', true) as Language
  const force = options.getBoolean('force') ?? false
  await context.guilds.setLanguage(guildId, language, force)
  const replyLanguage = await context.guilds.replyLanguage(guildId, locale)
  return reply(
    interaction,
    { ...context, language: replyLanguage },
    force ? 'languageForced' : 'languageSaved',
    { language: t(language, 'languageName') }
  )
}

const HANDLERS: Record<string, Handler> = {
  server: setServer,
  status: createPanel,
  remove: removePanels,
  language: setLanguage,
}

export const setupCommand: Command = {
  data: describe(new SlashCommandBuilder().setName('setup'), 'setupCommand')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((subcommand) =>
      describe(subcommand.setName('server'), 'setupServerCommand').addStringOption((option) =>
        serverOption(option).setRequired(true)
      )
    )
    .addSubcommand((subcommand) =>
      describe(subcommand.setName('status'), 'setupStatusCommand')
        .addChannelOption((option) =>
          describe(option.setName('channel'), 'channelOption')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true)
        )
        .addStringOption(serverOption)
    )
    .addSubcommand((subcommand) => describe(subcommand.setName('remove'), 'setupRemoveCommand'))
    .addSubcommand((subcommand) =>
      describe(subcommand.setName('language'), 'setupLanguageCommand')
        .addStringOption((option) =>
          describe(option.setName('language'), 'languageOption')
            .setRequired(true)
            .addChoices(...LANGUAGES.map((value) => ({ name: t(value, 'languageName'), value })))
        )
        .addBooleanOption((option) => describe(option.setName('force'), 'forceOption'))
    )
    .toJSON(),

  async run(interaction, context) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral })
    return HANDLERS[interaction.options.getSubcommand()](interaction, context)
  },
}
