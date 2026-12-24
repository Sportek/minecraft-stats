import { ChannelType, PermissionFlagsBits, type Guild } from 'discord.js'

type ChannelKind = ChannelType.GuildText | ChannelType.GuildForum

interface CategoryLayout {
  name: string
  /** Restricts the whole category to these roles. */
  visibleTo?: string[]
  channels: { name: string; type?: ChannelKind; readOnly?: boolean }[]
}

export const ROLES = [
  { name: 'Admin', color: 0xef4444, hoist: true },
  { name: 'Support', color: 0xf59e0b, hoist: true },
  { name: 'Verified Owner', color: 0x22c55e, hoist: true },
  { name: 'Linked Member', color: 0x3b82f6, hoist: false },
  { name: 'Announcements', color: 0x6b7280, hoist: false },
  { name: 'Leaderboards', color: 0x6b7280, hoist: false },
]

export const LAYOUT: CategoryLayout[] = [
  {
    name: 'Welcome',
    channels: [
      { name: 'welcome-and-rules', readOnly: true },
      { name: 'announcements', readOnly: true },
      { name: 'site-updates', readOnly: true },
    ],
  },
  {
    name: 'Community',
    channels: [{ name: 'general' }, { name: 'general-fr' }, { name: 'share-your-server' }],
  },
  {
    name: 'Stats',
    channels: [{ name: 'bot-commands' }, { name: 'leaderboards', readOnly: true }],
  },
  {
    name: 'Support',
    channels: [
      { name: 'help', type: ChannelType.GuildForum },
      { name: 'bugs-and-ideas', type: ChannelType.GuildForum },
    ],
  },
  {
    name: 'Owners',
    visibleTo: ['Verified Owner', 'Admin', 'Support'],
    channels: [{ name: 'owners' }],
  },
  {
    name: 'Staff',
    visibleTo: ['Admin', 'Support'],
    channels: [{ name: 'staff' }, { name: 'site-moderation' }],
  },
]

/** Creates whatever is missing and never edits or deletes what exists. Forums need a community server. */
export async function applyLayout(guild: Guild) {
  const existingRoles = await guild.roles.fetch()
  const roleIds = new Map<string, string>()
  for (const role of ROLES) {
    const existing = existingRoles.find(({ name }) => name === role.name)
    const { id } =
      existing ??
      (await guild.roles.create({
        name: role.name,
        colors: { primaryColor: role.color },
        hoist: role.hoist,
      }))
    roleIds.set(role.name, id)
  }

  const channels = await guild.channels.fetch()
  const me = await guild.members.fetchMe()
  const isCommunity = guild.features.includes('COMMUNITY')

  for (const { name, visibleTo, channels: children } of LAYOUT) {
    const restricted = visibleTo && [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      ...[me.id, ...visibleTo.map((role) => roleIds.get(role)!)].map((id) => ({
        id,
        allow: [PermissionFlagsBits.ViewChannel],
      })),
    ]
    const category =
      channels.find((channel) => channel?.type === ChannelType.GuildCategory && channel.name === name) ??
      (await guild.channels.create({
        name,
        type: ChannelType.GuildCategory,
        permissionOverwrites: restricted,
      }))

    for (const child of children) {
      if (channels.some((channel) => channel?.name === child.name)) continue
      const type = child.type ?? ChannelType.GuildText
      await guild.channels.create({
        name: child.name,
        type: isCommunity ? type : ChannelType.GuildText,
        parent: category.id,
        permissionOverwrites: child.readOnly
          ? [
              { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.SendMessages] },
              { id: me.id, allow: [PermissionFlagsBits.SendMessages] },
            ]
          : undefined,
      })
    }
  }
}
