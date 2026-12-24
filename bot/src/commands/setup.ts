import {
  ChannelType,
  escapeMarkdown,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from 'discord.js'
import { LANGUAGES, t, type Language } from '../i18n.js'
import { serverMessage } from '../messages.js'
import { serverOption, targetServer } from './shared.js'
import type { Command, CommandContext } from './types.js'

export const MAX_PANELS_PER_GUILD = 5

const LANGUAGE_NAMES: Record<Language, string> = { fr: 'Français', en: 'English', es: 'Español' }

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
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configure Minecraft Stats on this Discord server')
    .setDescriptionLocalizations({
      'fr': 'Configurer Minecraft Stats sur ce serveur Discord',
      'es-ES': 'Configurar Minecraft Stats en este servidor de Discord',
    })
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((subcommand) =>
      subcommand
        .setName('server')
        .setDescription('Choose the default Minecraft server here')
        .setDescriptionLocalizations({ 'fr': 'Choisir le serveur Minecraft par défaut ici' })
        .addStringOption((option) => serverOption(option).setRequired(true))
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('status')
        .setDescription('Post a live status message')
        .setDescriptionLocalizations({ 'fr': 'Publier un statut en direct' })
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Where to post it')
            .setDescriptionLocalizations({ 'fr': 'Salon de publication' })
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true)
        )
        .addStringOption(serverOption)
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('remove')
        .setDescription('Stop updating the live statuses')
        .setDescriptionLocalizations({ 'fr': 'Arrêter les statuts en direct' })
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('language')
        .setDescription('Language of the live statuses')
        .setDescriptionLocalizations({ 'fr': 'Langue des statuts en direct' })
        .addStringOption((option) =>
          option
            .setName('language')
            .setDescription('Language')
            .setRequired(true)
            .addChoices(...LANGUAGES.map((value) => ({ name: LANGUAGE_NAMES[value], value })))
        )
    )
    .toJSON(),

  async run(interaction, context) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral })
    return HANDLERS[interaction.options.getSubcommand()](interaction, context)
  },
}
