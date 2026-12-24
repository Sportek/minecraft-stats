import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError, StatsApi } from '../src/clients/stats_api.js'

test('shares one request between concurrent reads', async () => {
  let calls = 0
  const api = new StatsApi('http://api', async () => {
    calls++
    return Response.json([{ server: { id: 1 } }])
  })

  await Promise.all([api.listServers(), api.listServers()])

  assert.equal(calls, 1)
})

test('does not cache a failure and reports a removed server', async () => {
  const statuses = [410, 200]
  const api = new StatsApi('http://api', async () =>
    Response.json({}, { status: statuses.shift() })
  )

  await assert.rejects(api.getServer(1), (error: ApiError) => error.isGone)
  await api.getServer(1)
})
