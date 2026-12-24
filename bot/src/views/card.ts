import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js'
import { t, type Language } from '../i18n/index.js'
import type { Server } from '../models/server.js'
import { bannerUrl, type Banner } from './banners.js'
import { serverUrl } from './format.js'
import type { SiteLinks } from './links.js'

const ACCENT_COLOR = 0x27272b

export const text = (content: string) => new TextDisplayBuilder().setContent(content)

export function card(links?: SiteLinks, banner?: Banner) {
  const container = new ContainerBuilder().setAccentColor(ACCENT_COLOR)
  const url = links && banner && bannerUrl(links.websiteUrl, banner)
  if (url) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems((item) => item.setURL(url))
    )
  }
  return container
}

export function addWithIcon(
  container: ContainerBuilder,
  links: SiteLinks,
  server: Server,
  content: string
) {
  if (!server.imageUrl) return container.addTextDisplayComponents(text(content))
  const icon = new ThumbnailBuilder().setURL(`${links.assetsUrl}${server.imageUrl}.png`)
  return container.addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(text(content)).setThumbnailAccessory(icon)
  )
}

export const linkButton = (label: string, url: string) =>
  new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(label).setURL(url)

export function serverButtons(links: SiteLinks, language: Language, serverId: number) {
  const url = serverUrl(links, serverId)
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    linkButton(t(language, 'vote'), url),
    linkButton(t(language, 'page'), url)
  )
}

const IMAGE_NAME = 'card.png'

export function imageCard(image: Buffer) {
  return card().addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems((item) => item.setURL(`attachment://${IMAGE_NAME}`))
  )
}

export const cardMessage = (container: ContainerBuilder, image?: Buffer | null) => ({
  flags: MessageFlags.IsComponentsV2 as const,
  components: [container],
  files: image ? [new AttachmentBuilder(image, { name: IMAGE_NAME })] : [],
})
