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
import { MAX_ALERTS_PER_GUILD } from '../services/alert_service.js'
import { MAX_PANELS_PER_GUILD } from '../services/panel_service.js'
import { noticeView } from '../views/notice_view.js'
import { serverView } from '../views/server_view.js'
import { serverOption, targetServer } from './options.js'
import type { Command, CommandContext } from './types.js'

const ALERT_PERMISSIONS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks,
]
const PANEL_PERMISSIONS = [...ALERT_PERMISSIONS, PermissionFlagsBits.AttachFiles]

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

const createAlert: Handler = async (interaction, context) => {
  const { guilds, servers, alerts } = context
  const { guildId } = interaction
  const target = await targetServer(interaction.options.getString('name'), guildId, context)
  if ('error' in target) return reply(interaction, context, target.error)
  if (await alerts.isFull(guildId, target.serverId)) {
    return reply(interaction, context, 'alertLimit', { max: MAX_ALERTS_PER_GUILD })
  }

  const channel = interaction.options.getChannel('channel', true, [
    ChannelType.GuildText,
    ChannelType.GuildAnnouncement,
  ])
  const me = await interaction.guild.members.fetchMe()
  if (!channel.permissionsFor(me).has(ALERT_PERMISSIONS)) {
    return reply(interaction, context, 'missingAlertPermissions', { channel: `${channel}` })
  }

  const server = await servers.find(target.serverId)
  await alerts.subscribe(guildId, channel.id, server)
  return reply(interaction, context, 'alertCreated', {
    name: escapeMarkdown(server.name),
    channel: `${channel}`,
  })
}

const createWeekly: Handler = async (interaction, context) => {
  const channel = interaction.options.getChannel('channel', true, [
    ChannelType.GuildText,
    ChannelType.GuildAnnouncement,
  ])
  const me = await interaction.guild.members.fetchMe()
  if (!channel.permissionsFor(me).has(PANEL_PERMISSIONS)) {
    return reply(interaction, context, 'missingPermissions', { channel: `${channel}` })
  }

  await context.weekly.subscribe(interaction.guildId, channel.id)
  return reply(interaction, context, 'weeklyCreated', { channel: `${channel}` })
}

const removeAll: Handler = async (interaction, context) => {
  const panels = await context.panels.removeAll(interaction.guildId)
  const alerts = await context.alerts.removeAll(interaction.guildId)
  await context.weekly.remove(interaction.guildId)
  return reply(interaction, context, 'removed', { panels, alerts })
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
  alerts: createAlert,
  weekly: createWeekly,
  remove: removeAll,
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
    .addSubcommand((subcommand) =>
      describe(subcommand.setName('alerts'), 'setupAlertsCommand')
        .addChannelOption((option) =>
          describe(option.setName('channel'), 'channelOption')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true)
        )
        .addStringOption(serverOption)
    )
    .addSubcommand((subcommand) =>
      describe(subcommand.setName('weekly'), 'setupWeeklyCommand').addChannelOption((option) =>
        describe(option.setName('channel'), 'channelOption')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
          .setRequired(true)
      )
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
