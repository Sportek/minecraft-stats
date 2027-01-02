import { test } from '@japa/runner'

const PATH = '/api/v1/categories'

test.group('Rate limiter', () => {
  test('gives page rendering a far larger budget than a visitor', async ({ client, assert }) => {
    const render = await client.get(PATH).header('X-Page-Render', '1')
    const forged = await client
      .get(PATH)
      .header('X-Page-Render', '1')
      .header('X-Forwarded-For', '203.0.113.7')

    assert.equal(render.header('x-ratelimit-limit'), '400')
    assert.equal(forged.header('x-ratelimit-limit'), '8')
  })

  test('still answers 429 to a visitor over the limit', async ({ client }) => {
    const visit = () => client.get(PATH).header('CF-Connecting-IP', '203.0.113.8')
    for (let index = 0; index < 8; index++) await visit()

    const response = await visit()

    response.assertStatus(429)
  })
})
