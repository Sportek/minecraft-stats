import LinkPage from '#models/link_page'
import LinkPageReport from '#models/link_page_report'
import LinkPlatform from '#models/link_platform'
import User from '#models/user'
import LinkModerationService from '#services/link_moderation_service'
import WebRiskService from '#services/web_risk_service'
import env from '#start/env'
import testUtils from '@adonisjs/core/services/test_utils'
import redis from '@adonisjs/redis/services/main'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

const uid = () => randomUUID().replace(/-/g, '').slice(0, 10)
const BAD_URL = 'https://evil.example.com/login'

async function createUser(role: User['role'] = 'user') {
  const user = await User.create({
    username: `lmo_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    role,
    verified: true,
  })
  const accessToken = await User.accessTokens.create(user)
  return { user, token: accessToken.value!.release() }
}

async function createPage(client: ApiClient) {
  const { token } = await createUser()
  const handle = `m${uid()}`
  const created = await client
    .post('/api/v1/account/link-page')
    .bearerToken(token)
    .json({ handle, displayName: 'NovaBuilds' })
  created.assertStatus(201)
  return { token, handle, id: created.body().id as number }
}

async function saveLink(client: ApiClient, token: string, url: string) {
  const website = await LinkPlatform.query().whereRaw("domains = '{}'").first()
  return client
    .put('/api/v1/account/link-page/blocks')
    .bearerToken(token)
    .json({
      blocks: [{ type: 'link', title: 'Shop', items: [{ platformId: website?.id ?? null, url }] }],
    })
}

function fakeWebRisk(calls: string[] = []) {
  const realFetch = globalThis.fetch
  env.set('WEB_RISK_API_KEY', 'test-key')
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.hostname !== 'webrisk.googleapis.com') return realFetch(input, init)
    calls.push(url.searchParams.get('uri')!)
    const flagged = url.searchParams.get('uri') === BAD_URL
    return Response.json(flagged ? { threat: { threatTypes: ['SOCIAL_ENGINEERING'] } } : {})
  }
  return () => {
    globalThis.fetch = realFetch
    env.set('WEB_RISK_API_KEY', '')
  }
}

test.group('Link page moderation', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(async () => {
    const keys = await redis.keys('mcstats:webrisk:*')
    if (keys.length) await redis.del(...keys)
  })

  test('asks Google once a week per address, within the cap', async ({ assert, cleanup }) => {
    const calls: string[] = []
    cleanup(fakeWebRisk(calls))
    const urls = ['https://a.example.com/', 'https://b.example.com/', BAD_URL]

    await WebRiskService.unsafeAmong([...urls, ...urls], 2)
    assert.lengthOf(calls, 2)
    const unsafe = await WebRiskService.unsafeAmong(urls)
    await WebRiskService.unsafeAmong(urls)

    assert.sameMembers(calls, urls)
    assert.deepEqual([...unsafe], [BAD_URL])
  })

  test('refuses a link that Web Risk flags', async ({ client, cleanup }) => {
    const { token } = await createPage(client)
    cleanup(fakeWebRisk())

    const refused = await saveLink(client, token, BAD_URL)
    refused.assertStatus(422)
    refused.assertBodyContains({ errors: [{ field: 'blocks.0.items.0.url' }] })
    const saved = await saveLink(client, token, 'https://example.com/shop')
    saved.assertStatus(200)
  })

  test('takes a reported page offline in one call', async ({ client, assert }) => {
    const { handle, id } = await createPage(client)
    const { token } = await createUser('support')

    const sent = await client
      .post(`/api/v1/link-pages/${handle}/report`)
      .json({ reason: 'phishing', details: 'Fake login' })
    sent.assertStatus(204)

    const queue = await client.get('/api/v1/admin/link-pages').bearerToken(token)
    queue.assertStatus(200)
    const entry = queue.body().find((page: { id: number }) => page.id === id)
    assert.equal(entry.reports[0].reason, 'phishing')

    const suspended = await client.post(`/api/v1/admin/link-pages/${id}/suspend`).bearerToken(token)
    suspended.assertStatus(204)
    const gone = await client.get(`/api/v1/link-pages/${handle}`)
    gone.assertStatus(410)
    const open = await LinkPageReport.query().where('link_page_id', id).where('status', 'open')
    assert.lengthOf(open, 0)

    await client.post(`/api/v1/admin/link-pages/${id}/restore`).bearerToken(token)
    const back = await client.get(`/api/v1/link-pages/${handle}`)
    back.assertStatus(200)
  })

  test('keeps the queue to moderators', async ({ client }) => {
    const { token } = await createUser()

    const response = await client.get('/api/v1/admin/link-pages').bearerToken(token)

    response.assertStatus(403)
  })

  test('suspends at night a page whose link turned bad, once', async ({
    client,
    assert,
    cleanup,
  }) => {
    const { token, id } = await createPage(client)
    const saved = await saveLink(client, token, BAD_URL)
    saved.assertStatus(200)
    cleanup(fakeWebRisk())
    const moderator = await createUser('admin')

    await LinkModerationService.recheckLinks()

    const page = await LinkPage.findOrFail(id)
    assert.isNotNull(page.suspendedAt)

    await LinkModerationService.resolveReports(page, moderator.user)
    await LinkModerationService.restore(page)
    await LinkModerationService.recheckLinks()

    await page.refresh()
    assert.isNull(page.suspendedAt)
  })
})

test.group('Link approvals', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(async () => {
    const keys = await redis.keys('mcstats:webrisk:*')
    if (keys.length) await redis.del(...keys)
  })

  const approve = (client: ApiClient, token: string, url: string) =>
    client.post('/api/v1/admin/link-approvals').bearerToken(token).json({ url })

  test('lets an owner save an address an admin approved', async ({ client, assert, cleanup }) => {
    const { token } = await createPage(client)
    const { token: admin } = await createUser('admin')
    cleanup(fakeWebRisk())

    for (const url of [BAD_URL, 'https://bit.ly/abc']) {
      const refused = await saveLink(client, token, url)
      refused.assertStatus(422)
      const approval = await approve(client, admin, url)
      approval.assertStatus(204)
      const saved = await saveLink(client, token, url)
      saved.assertStatus(200)
    }

    const listed = await client.get('/api/v1/admin/link-approvals').bearerToken(admin)
    assert.lengthOf(listed.body(), 2)
    const revoked = await client
      .delete(`/api/v1/admin/link-approvals/${listed.body()[0].id}`)
      .bearerToken(admin)
    revoked.assertStatus(204)
  })

  test('keeps the night run away from approved addresses', async ({ client, assert, cleanup }) => {
    const { token, id } = await createPage(client)
    const { token: admin } = await createUser('admin')
    const saved = await saveLink(client, token, BAD_URL)
    saved.assertStatus(200)
    const page = await LinkPage.findOrFail(id)
    await page.merge({ publishedAt: DateTime.now() }).save()
    const approval = await approve(client, admin, BAD_URL)
    approval.assertStatus(204)
    cleanup(fakeWebRisk())

    assert.equal(await LinkModerationService.recheckLinks(), 0)
    await page.refresh()
    assert.isNull(page.suspendedAt)
  })

  test('still refuses unsafe schemes, and anyone but an admin', async ({ client }) => {
    const { token: admin } = await createUser('admin')
    const { token: support } = await createUser('support')

    const insecure = await approve(client, admin, 'http://example.com/')
    insecure.assertStatus(422)
    const forbidden = await approve(client, support, BAD_URL)
    forbidden.assertStatus(403)
  })
})
