import { Routes, type Client } from 'discord.js'
import type { CardRenderer } from '../clients/card_renderer.js'
import type { ServerService } from '../services/server_service.js'
import { WEEKLY_SORTS, type WeeklyPublisher } from '../services/weekly_service.js'
import type { SiteLinks } from '../views/links.js'
import { rankingView } from '../views/ranking_view.js'
import { isMissing } from './errors.js'

export const createWeeklyPublisher = (
  client: Client,
  links: SiteLinks,
  servers: ServerService,
  cards: CardRenderer
): WeeklyPublisher => ({
  async publish({ channelId, guildId }, language) {
    let posted = 0
    try {
      for (const sort of WEEKLY_SORTS) {
        const rows = await servers.ranking(sort, null)
        const image = await cards.render({ card: 'top', sort, lang: language })
        const { flags, components, files } = rankingView(links, language, sort, rows, image)
        await client.rest.post(Routes.channelMessages(channelId), {
          body: { flags, components: components.map((component) => component.toJSON()) },
          files: files.map(({ name, attachment }) => ({ name: name!, data: attachment as Buffer })),
        })
        posted++
      }
      return 'published'
    } catch (error) {
      if (isMissing(error)) return 'missing'
      console.warn(`Weekly ranking of guild ${guildId} not sent:`, error)
      // Retrying would repeat the rankings already posted.
      return posted > 0 ? 'published' : 'failed'
    }
  },
})
