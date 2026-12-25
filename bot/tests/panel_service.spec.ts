import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../src/clients/stats_api.js'
import type { Panel } from '../src/models/panel.js'
import type { PanelRepository } from '../src/repositories/panel_repository.js'
import type { GuildService } from '../src/services/guild_service.js'
import { PanelService } from '../src/services/panel_service.js'
import type { ServerService } from '../src/services/server_service.js'

test('announces a removed server and drops the panels whose message is gone', async () => {
  const panel = (messageId: string): Panel => ({
    guildId: 'g',
    channelId: 'c',
    messageId,
    serverId: 1,
  })
  const deleted: string[] = []
  const published: unknown[] = []
  const service = new PanelService(
    {
      all: async () => [panel('kept'), panel('deleted')],
      delete: async (messageId: string) => void deleted.push(messageId),
    } as unknown as PanelRepository,
    { language: async () => 'en' } as unknown as GuildService,
    {
      overview: async () => {
        throw new ApiError(410)
      },
    } as unknown as ServerService,
    {
      publish: async ({ messageId }, _language, overview) => {
        published.push(overview)
        return messageId === 'deleted' ? 'missing' : 'published'
      },
    },
    0
  )

  await service.refresh()

  assert.deepEqual(published, [null, null])
  assert.deepEqual(deleted, ['deleted'])
})
