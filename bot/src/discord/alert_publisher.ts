import { Routes, type Client } from 'discord.js'
import type { AlertPublisher } from '../services/alert_service.js'
import { alertView } from '../views/alert_view.js'
import type { SiteLinks } from '../views/links.js'
import { isMissing } from './errors.js'

export const createAlertPublisher = (client: Client, links: SiteLinks): AlertPublisher => ({
  async publish(alert, language, server, event) {
    const { flags, components } = alertView(links, language, server, event)

    try {
      await client.rest.post(Routes.channelMessages(alert.channelId), {
        body: { flags, components: components.map((component) => component.toJSON()) },
      })
      return 'published'
    } catch (error) {
      if (isMissing(error)) return 'missing'
      console.warn(`Alert for server ${server.id} not sent:`, error)
      return 'failed'
    }
  },
})
