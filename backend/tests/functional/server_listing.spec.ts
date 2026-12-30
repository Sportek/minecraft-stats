import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

test.group('Server listing', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('accepts comma separated categories and languages', async ({ client }) => {
    const response = await client.get('/api/v1/servers/paginate?categoryIds=1,2&languageIds=1,2')

    response.assertStatus(200)
  })
})
