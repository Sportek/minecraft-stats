import { DiscordAPIError, RESTJSONErrorCodes, Routes, type Client } from 'discord.js'
import { t } from '../i18n/index.js'
import type { PanelPublisher } from '../services/panel_service.js'
import type { SiteLinks } from '../views/links.js'
import { noticeView } from '../views/notice_view.js'
import { serverView } from '../views/server_view.js'

const MISSING_CODES: (number | string)[] = [
  RESTJSONErrorCodes.UnknownChannel,
  RESTJSONErrorCodes.UnknownMessage,
]

export const createPanelPublisher = (client: Client, links: SiteLinks): PanelPublisher => ({
  async publish(panel, language, overview) {
    const { flags, components } = overview
      ? serverView(links, language, overview)
      : noticeView(links, t(language, 'gone'))

    try {
      await client.rest.patch(Routes.channelMessage(panel.channelId, panel.messageId), {
        body: {
          content: null,
          embeds: [],
          flags,
          components: components.map((component) => component.toJSON()),
        },
      })
    } catch (error) {
      if (error instanceof DiscordAPIError && MISSING_CODES.includes(error.code)) return 'missing'
      console.warn(`Panel ${panel.messageId} not updated:`, error)
    }
    return 'published'
  },
})
