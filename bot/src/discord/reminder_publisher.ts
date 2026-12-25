import { RESTJSONErrorCodes, DiscordAPIError, type Client } from 'discord.js'
import { t } from '../i18n/index.js'
import type { ReminderPublisher } from '../services/reminder_service.js'
import { card, cardMessage, serverButtons, text } from '../views/card.js'
import { serverLink } from '../views/format.js'
import type { SiteLinks } from '../views/links.js'

export const createReminderPublisher = (client: Client, links: SiteLinks): ReminderPublisher => ({
  async publish({ userId, language }, server) {
    const content = t(language, 'voteReminder', { name: serverLink(links, server) })
    const container = card()
      .addTextDisplayComponents(text(content))
      .addActionRowComponents(serverButtons(links, language, server.id))

    try {
      await client.users.send(userId, cardMessage(container))
      return 'published'
    } catch (error) {
      const closed =
        error instanceof DiscordAPIError &&
        error.code === RESTJSONErrorCodes.CannotSendMessagesToThisUser
      if (closed) return 'missing'
      console.warn(`Vote reminder for server ${server.id} not sent:`, error)
      return 'failed'
    }
  },
})
