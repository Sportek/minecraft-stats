import LinkBlock from '#models/link_block'
import LinkItem from '#models/link_item'
import LinkPage from '#models/link_page'
import LinkPageReport from '#models/link_page_report'
import Server from '#models/server'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

const uid = () => randomUUID().replace(/-/g, '').slice(0, 10)

async function createPage({ links = 3, ageDays = 8, listed = true } = {}) {
  const user = await User.create({
    username: `ldi_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    verified: true,
  })
  const page = await LinkPage.create({
    userId: user.id,
    displayName: 'NovaBuilds',
    locale: 'en',
    bio: 'Survival builds',
    avatarUrl: '/images/links/avatar.webp',
    listedInDirectory: listed,
    publishedAt: DateTime.now(),
    createdAt: DateTime.now().minus({ days: ageDays }),
  })
  const handle = `d${uid()}`
  await page.related('handles').create({ handle, isCurrent: true })
  for (let position = 0; position < links; position++) {
    const block = await LinkBlock.create({ linkPageId: page.id, type: 'link', position })
    await LinkItem.create({ linkBlockId: block.id, position: 0, url: 'https://example.com/' })
  }
  return { page, handle, user }
}

async function listedHandles(client: ApiClient, query = '') {
  const response = await client.get(`/api/v1/link-pages${query}`)
  response.assertStatus(200)
  return (response.body() as { handle: string }[]).map((entry) => entry.handle)
}

test.group('Link page directory', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('lists only complete pages without an open report', async ({ client, assert }) => {
    const complete = await createPage()
    const young = await createPage({ ageDays: 6 })
    const short = await createPage({ links: 2 })
    const reported = await createPage()
    await LinkPageReport.create({ linkPageId: reported.page.id, reason: 'other', status: 'open' })
    const banned = await createPage()
    await banned.user.merge({ blacklistedAt: DateTime.now() }).save()

    const handles = await listedHandles(client)

    assert.include(handles, complete.handle)
    assert.notInclude(handles, young.handle)
    assert.notInclude(handles, short.handle)
    assert.notInclude(handles, reported.handle)
    assert.notInclude(handles, banned.handle)
    const page = await client.get(`/api/v1/link-pages/${complete.handle}`)
    page.assertBodyContains({ indexable: true })
    const incomplete = await client.get(`/api/v1/link-pages/${short.handle}`)
    incomplete.assertBodyContains({ indexable: false })
  })

  test('shows on a server only the listed pages that feature it', async ({ client, assert }) => {
    const server = await Server.create({ name: `srv ${uid()}`, address: `${uid()}.example.com` })
    const featured = await createPage()
    const unlisted = await createPage({ listed: false })
    const other = await createPage()
    for (const { page } of [featured, unlisted]) {
      await LinkBlock.create({
        linkPageId: page.id,
        type: 'server',
        position: 9,
        serverId: server.id,
      })
    }

    assert.deepEqual(await listedHandles(client, `?serverId=${server.id}`), [featured.handle])
    assert.includeMembers(await listedHandles(client), [unlisted.handle, other.handle])
  })
})

test.group('Featured link pages', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function tokenFor(role: User['role']) {
    const { user } = await createPage()
    await user.merge({ role }).save()
    const accessToken = await User.accessTokens.create(user)
    return accessToken.value!.release()
  }

  const feature = (client: ApiClient, token: string, handle: string) =>
    client.post('/api/v1/admin/featured-link-pages').bearerToken(token).json({ handle })

  test('lists an incomplete page once an admin features it', async ({ client, assert }) => {
    const admin = await tokenFor('admin')
    const { page, handle } = await createPage({ links: 0, ageDays: 0 })
    await page.merge({ avatarUrl: null, bio: null }).save()

    const featured = await feature(client, admin, handle)
    featured.assertStatus(204)
    assert.include(await listedHandles(client), handle)
    const shown = await client.get(`/api/v1/link-pages/${handle}`)
    shown.assertBodyContains({ indexable: true })

    const removed = await client
      .delete(`/api/v1/admin/featured-link-pages/${page.id}`)
      .bearerToken(admin)
    removed.assertStatus(204)
    assert.notInclude(await listedHandles(client), handle)
  })

  test('never gets a page past moderation', async ({ client, assert }) => {
    const admin = await tokenFor('admin')
    const { page, handle } = await createPage()
    await LinkPageReport.create({ linkPageId: page.id, reason: 'other', status: 'open' })

    const featured = await feature(client, admin, handle)
    featured.assertStatus(204)

    assert.notInclude(await listedHandles(client), handle)
    const list = await client.get('/api/v1/admin/featured-link-pages').bearerToken(admin)
    list.assertBodyContains([{ handle, indexable: false }])
  })

  test('is reserved to admins', async ({ client }) => {
    const support = await tokenFor('support')
    const { handle } = await createPage()

    const forbidden = await feature(client, support, handle)
    forbidden.assertStatus(403)
  })

  test('names the public server a page shows, never a hidden one', async ({ client, assert }) => {
    const shown = await createPage()
    const hiding = await createPage()
    const visible = await Server.create({ name: `srv ${uid()}`, address: `${uid()}.example.com` })
    const hidden = await Server.create({
      name: `srv ${uid()}`,
      address: `${uid()}.example.com`,
      hiddenAt: DateTime.now(),
    })
    for (const [{ page }, server] of [
      [shown, visible],
      [hiding, hidden],
    ] as const) {
      await LinkBlock.create({
        linkPageId: page.id,
        type: 'server',
        position: 9,
        serverId: server.id,
      })
    }

    const response = await client.get('/api/v1/link-pages')
    const entries = response.body() as { handle: string; server: { id: number } | null }[]
    const serverOf = (handle: string) => entries.find((entry) => entry.handle === handle)?.server

    assert.equal(serverOf(shown.handle)?.id, visible.id)
    assert.isNull(serverOf(hiding.handle))
  })
})
