import { DiscordAPIError, RESTJSONErrorCodes, Routes, type Client } from 'discord.js'
import type { CardRenderer } from '../clients/card_renderer.js'
import { t } from '../i18n/index.js'
import type { PanelPublisher } from '../services/panel_service.js'
import type { SiteLinks } from '../views/links.js'
import { noticeView } from '../views/notice_view.js'
import { serverView } from '../views/server_view.js'

const MISSING_CODES: (number | string)[] = [
  RESTJSONErrorCodes.UnknownChannel,
  RESTJSONErrorCodes.UnknownMessage,
]

export const createPanelPublisher = (
  client: Client,
  links: SiteLinks,
  cards: CardRenderer
): PanelPublisher => ({
  async publish(panel, language, overview) {
    const image =
      overview && (await cards.render({ card: 'server', id: overview.server.id, lang: language }))
    const { flags, components, files } = overview
      ? serverView(links, language, overview, image)
      : noticeView(links, t(language, 'gone'))

    try {
      await client.rest.patch(Routes.channelMessage(panel.channelId, panel.messageId), {
        body: {
          content: null,
          embeds: [],
          flags,
          components: components.map((component) => component.toJSON()),
          // Replaces the previous image instead of piling new ones onto the message.
          attachments: files.map(({ name }, id) => ({ id, filename: name })),
        },
        files: files.map(({ name, attachment }) => ({ name: name!, data: attachment as Buffer })),
      })
    } catch (error) {
      if (error instanceof DiscordAPIError && MISSING_CODES.includes(error.code)) return 'missing'
      console.warn(`Panel ${panel.messageId} not updated:`, error)
    }
    return 'published'
  },
})
