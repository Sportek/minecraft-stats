import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ServerSummary } from '../src/api.js'
import { resolveServerId, searchServers } from '../src/search.js'

const server = (id: number, name: string, address: string): ServerSummary => ({
  id,
  name,
  address,
  port: 25565,
  type: 'java',
})

const servers = [server(1, 'SkyMine', 'sky.example.com'), server(2, 'Mineland', 'mineland.net')]

test('puts names starting with the query first', () => {
  assert.deepEqual(
    searchServers(servers, 'mine').map(({ id }) => id),
    [2, 1]
  )
})

test('resolves an id, a name or an address, and nothing partial', () => {
  assert.equal(resolveServerId(servers, '1'), 1)
  assert.equal(resolveServerId(servers, 'skymine'), 1)
  assert.equal(resolveServerId(servers, 'MineLand.net'), 2)
  assert.equal(resolveServerId(servers, 'mine'), null)
})
