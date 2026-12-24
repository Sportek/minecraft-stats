import {
  ChannelType,
  escapeMarkdown,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from 'discord.js'
import { describe, LANGUAGES, t, type Language } from '../i18n/index.js'
import { serverMessage } from '../messages.js'
import { serverOption, targetServer } from './shared.js'
import type { Command, CommandContext } from './types.js'

export const MAX_PANELS_PER_GUILD = 5

const PANEL_PERMISSIONS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks,
]

type Handler = (
  interaction: ChatInputCommandInteraction<'cached'>,
  context: CommandContext
) => Promise<unknown>

const setServer: Handler = async (interaction, context) => {
  const target = await targetServer(
    interaction.options.getString('name', true),
    interaction.guildId,
    context
  )
  if ('error' in target) return interaction.editReply(t(context.language, target.error))

  const { server } = await context.api.getServer(target.serverId)
  await context.store.setServer(interaction.guildId, server.id)
  return interaction.editReply(
    t(context.language, 'serverSaved', { name: escapeMarkdown(server.name) })
  )
}

const createPanel: Handler = async (interaction, context) => {
  const { api, config, store, language } = context
  const { guildId } = interaction
  const target = await targetServer(interaction.options.getString('name'), guildId, context)
  if ('error' in target) return interaction.editReply(t(language, target.error))

  if ((await store.panels(guildId)).length >= MAX_PANELS_PER_GUILD) {
    return interaction.editReply(t(language, 'panelLimit', { max: MAX_PANELS_PER_GUILD }))
  }

  const channel = interaction.options.getChannel('channel', true, [
    ChannelType.GuildText,
    ChannelType.GuildAnnouncement,
  ])
  const me = await interaction.guild.members.fetchMe()
  if (!channel.permissionsFor(me).has(PANEL_PERMISSIONS)) {
    return interaction.editReply(t(language, 'missingPermissions', { channel: `${channel}` }))
  }

  const [details, monthlyVotes] = await Promise.all([
    api.getServer(target.serverId),
    api.getMonthlyVotes(target.serverId),
  ])
  const guildLanguage = (await store.settings(guildId)).language ?? 'en'
  const message = await channel.send(serverMessage(config, guildLanguage, details, monthlyVotes))
  await store.addPanel({ guildId, channelId: channel.id, messageId: message.id, serverId: target.serverId })
  return interaction.editReply(t(language, 'panelCreated', { channel: `${channel}` }))
}

const removePanels: Handler = async (interaction, { store, language }) => {
  const panels = await store.panels(interaction.guildId)
  for (const panel of panels) await store.removePanel(panel.messageId)
  return interaction.editReply(t(language, 'panelRemoved', { count: panels.length }))
}

const setLanguage: Handler = async (interaction, { store }) => {
  const language = interaction.options.getString('language', true) as Language
  await store.setLanguage(interaction.guildId, language)
  return interaction.editReply(t(language, 'languageSaved'))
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
      describe(subcommand.setName('language'), 'setupLanguageCommand').addStringOption((option) =>
        describe(option.setName('language'), 'languageOption')
          .setRequired(true)
          .addChoices(...LANGUAGES.map((value) => ({ name: t(value, 'languageName'), value })))
      )
    )
    .toJSON(),

  async run(interaction, context) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral })
    return HANDLERS[interaction.options.getSubcommand()](interaction, context)
  },
}
