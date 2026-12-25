import { Routes, type Client } from 'discord.js'
import type { CardRenderer } from '../clients/card_renderer.js'
import type { AlertPublisher } from '../services/alert_service.js'
import { alertView } from '../views/alert_view.js'
import type { SiteLinks } from '../views/links.js'
import { isMissing } from './errors.js'

export const createAlertPublisher = (
  client: Client,
  links: SiteLinks,
  cards: CardRenderer
): AlertPublisher => ({
  async publish(alert, language, server, event) {
    const image = await cards.render({ card: 'alert', id: server.id, event, lang: language })
    const { flags, components, files } = alertView(links, language, server, event, image)

    try {
      await client.rest.post(Routes.channelMessages(alert.channelId), {
        body: { flags, components: components.map((component) => component.toJSON()) },
        files: files.map(({ name, attachment }) => ({ name: name!, data: attachment as Buffer })),
      })
      return 'published'
    } catch (error) {
      if (isMissing(error)) return 'missing'
      console.warn(`Alert for server ${server.id} not sent:`, error)
      return 'failed'
    }
  },
})
