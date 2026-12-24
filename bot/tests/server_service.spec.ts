import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { StatsApi } from '../src/clients/stats_api.js'
import type { ServerSummary } from '../src/models/server.js'
import { ServerService } from '../src/services/server_service.js'

const server = (id: number, name: string, address: string): ServerSummary => ({
  id,
  name,
  address,
  port: 25565,
  type: 'java',
})

const servers = [server(1, 'SkyMine', 'sky.example.com'), server(2, 'Mineland', 'mineland.net')]

const service = new ServerService({ listServers: async () => servers } as unknown as StatsApi)

test('puts names starting with the query first', async () => {
  assert.deepEqual(
    (await service.search('mine')).map(({ id }) => id),
    [2, 1]
  )
})

test('resolves an id, a name or an address, and nothing partial', async () => {
  assert.equal(await service.resolveId('1'), 1)
  assert.equal(await service.resolveId('skymine'), 1)
  assert.equal(await service.resolveId('MineLand.net'), 2)
  assert.equal(await service.resolveId('mine'), null)
})
