import { setTimeout as sleep } from 'node:timers/promises'
import { DiscordAPIError, RESTJSONErrorCodes, Routes, type Client } from 'discord.js'
import { ApiError, type StatsApi } from './api.js'
import type { Config } from './config.js'
import { t, type Language } from './i18n/index.js'
import { serverMessage } from './messages.js'
import type { Panel, Store } from './store.js'

export const REFRESH_INTERVAL_MS = 10 * 60_000
// Two API reads per server: this stays under the public rate limits.
const DELAY_BETWEEN_SERVERS_MS = 2500

const DEAD_PANEL_CODES: (number | string)[] = [
  RESTJSONErrorCodes.UnknownChannel,
  RESTJSONErrorCodes.UnknownMessage,
]

export interface PanelContext {
  client: Client
  config: Config
  api: StatsApi
  store: Store
}

async function panelContent({ config, api }: PanelContext, serverId: number) {
  try {
    const [details, monthlyVotes] = await Promise.all([
      api.getServer(serverId),
      api.getMonthlyVotes(serverId),
    ])
    return (language: Language) => serverMessage(config, language, details, monthlyVotes)
  } catch (error) {
    if (!(error instanceof ApiError && error.isGone)) throw error
    return (language: Language) => ({ content: t(language, 'gone'), embeds: [], components: [] })
  }
}

async function editPanel(
  { client, store }: PanelContext,
  panel: Panel,
  content: Awaited<ReturnType<typeof panelContent>>
) {
  const language = (await store.settings(panel.guildId)).language ?? 'en'
  const { embeds, components, ...rest } = content(language)

  try {
    await client.rest.patch(Routes.channelMessage(panel.channelId, panel.messageId), {
      body: {
        content: '',
        ...rest,
        embeds: embeds.map((embed) => embed.toJSON()),
        components: components.map((row) => row.toJSON()),
      },
    })
  } catch (error) {
    if (error instanceof DiscordAPIError && DEAD_PANEL_CODES.includes(error.code)) {
      await store.removePanel(panel.messageId)
      return
    }
    console.warn(`Panel ${panel.messageId} not updated:`, error)
  }
}

export async function refreshPanels(context: PanelContext) {
  const byServer = Map.groupBy(await context.store.panels(), (panel) => panel.serverId)

  for (const [serverId, panels] of byServer) {
    try {
      const content = await panelContent(context, serverId)
      for (const panel of panels) await editPanel(context, panel, content)
    } catch (error) {
      console.warn(`Server ${serverId} not refreshed:`, error)
    }
    await sleep(DELAY_BETWEEN_SERVERS_MS)
  }
}

export function startPanelRefresh(context: PanelContext) {
  const run = async () => {
    await refreshPanels(context).catch((error) => console.warn('Panels not refreshed:', error))
    setTimeout(run, REFRESH_INTERVAL_MS)
  }
  setTimeout(run, REFRESH_INTERVAL_MS)
}
