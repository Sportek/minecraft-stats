import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Store } from '../src/store.js'

test('keeps settings and panels separate for each guild', () => {
  const store = new Store(':memory:')
  store.setServer('a', 1)
  store.setLanguage('a', 'fr')
  store.setServer('b', 2)
  store.addPanel({ guildId: 'a', channelId: 'c1', messageId: 'm1', serverId: 1 })
  store.addPanel({ guildId: 'b', channelId: 'c2', messageId: 'm2', serverId: 2 })

  assert.deepEqual(store.settings('a'), { language: 'fr', serverId: 1 })
  assert.deepEqual(store.settings('b'), { language: null, serverId: 2 })

  store.removeGuild('a')

  assert.deepEqual(store.settings('a'), { language: null, serverId: null })
  assert.deepEqual(
    store.panels().map(({ messageId }) => messageId),
    ['m2']
  )
})
