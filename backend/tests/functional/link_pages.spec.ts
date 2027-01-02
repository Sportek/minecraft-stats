import LinkItem from '#models/link_item'
import LinkPage from '#models/link_page'
import LinkPlatform from '#models/link_platform'
import Server from '#models/server'
import User from '#models/user'
import env from '#start/env'
import drive from '@adonisjs/drive/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

function uid() {
  return randomUUID().replace(/-/g, '').slice(0, 10)
}

async function createMember(fields: Partial<User> = {}) {
  const user = await User.create({
    username: `lnk_${uid()}`,
    email: `${uid()}@example.com`,
    password: 'password123',
    role: 'user',
    verified: true,
    ...fields,
  })
  const token = await User.accessTokens.create(user)
  return { user, token: token.value!.release() }
}

async function createPage(client: ApiClient, handle = `h${uid()}`) {
  const member = await createMember()
  const response = await client
    .post('/api/v1/account/link-page')
    .bearerToken(member.token)
    .json({ handle, displayName: 'NovaBuilds' })
  response.assertStatus(201)
  return { ...member, handle, id: response.body().id as number }
}

function saveBlocks(client: ApiClient, token: string, blocks: object[]) {
  return client.put('/api/v1/account/link-page/blocks').bearerToken(token).json({ blocks })
}

function platform(name: string) {
  return LinkPlatform.findByOrFail('name', name)
}

test.group('Link pages: creation and handles', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('a verified member creates a page that anyone can read', async ({ client, assert }) => {
    const { handle } = await createPage(client)

    const response = await client.get(`/api/v1/link-pages/${handle.toUpperCase()}`)

    response.assertStatus(200)
    response.assertBodyContains({ handle, displayName: 'NovaBuilds', blocks: [] })
    assert.notProperty(response.body(), 'suspendedAt')
    assert.equal(response.header('cache-control'), 'no-store')
  })

  test('requires a verified email', async ({ client }) => {
    const { token } = await createMember({ verified: false })

    const response = await client
      .post('/api/v1/account/link-page')
      .bearerToken(token)
      .json({ handle: 'unverified', displayName: 'Nope' })

    response.assertStatus(403)
  })

  test('allows one page per account', async ({ client }) => {
    const { token } = await createPage(client)

    const response = await client
      .post('/api/v1/account/link-page')
      .bearerToken(token)
      .json({ handle: `h${uid()}`, displayName: 'Again' })

    response.assertStatus(409)
  })

  test('refuses the handle {$i}')
    .with([
      ['ab', 422],
      ['has.dot', 422],
      ['-dash', 422],
      ['Mine_Craft', 422],
    ] as const)
    .run(async ({ client }, [handle, status]) => {
      const { token } = await createMember()

      const response = await client
        .post('/api/v1/account/link-page')
        .bearerToken(token)
        .json({ handle, displayName: 'Nope' })

      response.assertStatus(status)
    })

  test('refuses a handle already taken and says so', async ({ client }) => {
    const { handle } = await createPage(client)
    const { token } = await createMember()

    const check = await client.get(`/api/v1/link-handles/${handle}`).bearerToken(token)
    const create = await client
      .post('/api/v1/account/link-page')
      .bearerToken(token)
      .json({ handle, displayName: 'Copycat' })

    check.assertBody({ handle, available: false, reason: 'taken' })
    create.assertStatus(409)
  })

  test('keeps old handles working, up to three names', async ({ client, assert }) => {
    const { token, handle } = await createPage(client)
    const rename = (to: string) =>
      client.patch('/api/v1/account/link-page').bearerToken(token).json({ handle: to })
    const [second, third, fourth] = [`b${uid()}`, `c${uid()}`, `d${uid()}`]

    const toSecond = await rename(second)
    toSecond.assertStatus(200)
    const viaOld = await client.get(`/api/v1/link-pages/${handle}`)
    viaOld.assertBodyContains({ handle: second })

    const toThird = await rename(third)
    toThird.assertStatus(200)
    const tooMany = await rename(fourth)
    tooMany.assertStatus(422)

    const back = await rename(handle)
    back.assertStatus(200)
    assert.equal(back.body().handle, handle)
    assert.sameMembers(back.body().previousHandles, [second, third])
  })
})

test.group('Link pages: visibility', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('hides an unpublished page', async ({ client }) => {
    const { token, handle } = await createPage(client)

    await client.patch('/api/v1/account/link-page').bearerToken(token).json({ published: false })

    const response = await client.get(`/api/v1/link-pages/${handle}`)
    response.assertStatus(404)
  })

  test('answers 410 for a suspended page, which cannot be deleted', async ({ client }) => {
    const { token, handle, id } = await createPage(client)
    await LinkPage.query().where('id', id).update({ suspendedAt: DateTime.now().toSQL() })

    const read = await client.get(`/api/v1/link-pages/${handle}`)
    const remove = await client.delete('/api/v1/account/link-page').bearerToken(token)

    read.assertStatus(410)
    remove.assertStatus(403)
  })

  test('answers 410 when the owner is banned', async ({ client }) => {
    const { user, handle } = await createPage(client)
    user.blacklistedAt = DateTime.now()
    await user.save()

    const response = await client.get(`/api/v1/link-pages/${handle}`)

    response.assertStatus(410)
  })

  test('deleting a page frees its handle', async ({ client }) => {
    const { token, handle } = await createPage(client)

    const remove = await client.delete('/api/v1/account/link-page').bearerToken(token)
    remove.assertStatus(204)

    await createPage(client, handle)
  })

  test('is closed when LINK_PAGES_ENABLED is false', async ({ client, cleanup }) => {
    const { handle } = await createPage(client)
    env.set('LINK_PAGES_ENABLED', false)
    cleanup(() => env.set('LINK_PAGES_ENABLED', true))

    const response = await client.get(`/api/v1/link-pages/${handle}`)

    response.assertStatus(404)
  })
})

test.group('Link pages: blocks', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('saves the list in order and keeps ids across saves', async ({ client, assert }) => {
    const { token, handle } = await createPage(client)
    const youtube = await platform('YouTube')
    const link = {
      type: 'link',
      title: 'Channel',
      items: [{ platformId: youtube.id, url: 'https://youtube.com/@nova' }],
    }

    const first = await saveBlocks(client, token, [{ type: 'section', title: 'Mine' }, link])
    first.assertStatus(200)
    const [section, saved] = first.body().blocks

    const second = await saveBlocks(client, token, [
      { ...link, id: saved.id, items: [{ ...link.items[0], id: saved.items[0].id }] },
      { id: section.id, type: 'section', title: 'Renamed', visible: false },
    ])

    second.assertStatus(200)
    assert.deepEqual(
      second.body().blocks.map((block: { id: number }) => block.id),
      [saved.id, section.id]
    )
    assert.equal(second.body().blocks[0].items[0].id, saved.items[0].id)
    const published = await client.get(`/api/v1/link-pages/${handle}`)
    assert.lengthOf(published.body().blocks, 1)
    assert.equal(published.body().blocks[0].items[0].platform.name, 'YouTube')
  })

  test('archives what is left out instead of deleting it', async ({ client, assert }) => {
    const { token } = await createPage(client)
    const first = await saveBlocks(client, token, [
      { type: 'link', items: [{ url: 'https://example.com' }] },
    ])
    const itemId = first.body().blocks[0].items[0].id

    const second = await saveBlocks(client, token, [])

    second.assertBodyContains({ blocks: [] })
    const item = await LinkItem.findOrFail(itemId)
    assert.isNotNull(item.archivedAt)
  })

  test('refuses {$i}')
    .with([
      { type: 'link', items: [{ url: 'https://bit.ly/x' }] },
      { type: 'link', items: [] },
      { type: 'section' },
      { type: 'server', serverId: 999_999_999 },
      { type: 'link', imageUrl: '/images/links/1-x.webp', items: [{ url: 'https://a.com' }] },
      { type: 'link', id: 999_999_999, items: [{ url: 'https://a.com' }] },
    ])
    .run(async ({ client }, block) => {
      const { token } = await createPage(client)

      const response = await saveBlocks(client, token, [block])

      response.assertStatus(422)
    })

  test('a disabled link type keeps existing links but takes no new one', async ({ client }) => {
    const { token } = await createPage(client)
    const twitch = await platform('Twitch')
    const item = { platformId: twitch.id, url: 'https://twitch.tv/nova' }
    const first = await saveBlocks(client, token, [{ type: 'link', items: [item] }])
    const block = first.body().blocks[0]
    twitch.enabled = false
    await twitch.save()

    const kept = await saveBlocks(client, token, [
      { id: block.id, type: 'link', items: [{ ...item, id: block.items[0].id }] },
    ])
    const added = await saveBlocks(client, token, [{ type: 'link', items: [item] }])

    kept.assertStatus(200)
    added.assertStatus(422)
  })

  test('drops a server block once the server is hidden', async ({ client, assert }) => {
    const { token, handle } = await createPage(client)
    const server = await Server.create({
      name: 'SkyRealm',
      address: `lnk-${uid()}.example.com`,
      port: 25565,
      type: 'java',
    })
    const saved = await saveBlocks(client, token, [{ type: 'server', serverId: server.id }])
    const block = saved.body().blocks[0]
    server.hiddenAt = DateTime.now()
    await server.save()

    const published = await client.get(`/api/v1/link-pages/${handle}`)
    const resaved = await saveBlocks(client, token, [
      { id: block.id, type: 'server', serverId: server.id },
    ])

    assert.lengthOf(published.body().blocks, 0)
    resaved.assertStatus(200)
  })

  test('stores an uploaded image and deletes it once unused', async ({ client, assert }) => {
    const disk = drive.fake()
    const { token, handle } = await createPage(client)
    const png = await sharp({
      create: { width: 20, height: 20, channels: 3, background: '#22c55e' },
    })
      .png()
      .toBuffer()

    const upload = await client
      .post('/api/v1/account/link-page/images')
      .bearerToken(token)
      .file('image', png, { filename: 'avatar.png' })
    upload.assertStatus(201)
    const url = upload.body().url as string

    await client.patch('/api/v1/account/link-page').bearerToken(token).json({ avatarUrl: url })
    const published = await client.get(`/api/v1/link-pages/${handle}`)
    assert.equal(published.body().avatarUrl, url)
    disk.assertExists(url.slice(1))

    await client.patch('/api/v1/account/link-page').bearerToken(token).json({ avatarUrl: null })
    disk.assertMissing(url.slice(1))

    const second = await client
      .post('/api/v1/account/link-page/images')
      .bearerToken(token)
      .file('image', png, { filename: 'card.png' })
    const cardImage = second.body().url as string
    const saved = await saveBlocks(client, token, [
      { type: 'card', title: 'Map', imageUrl: cardImage },
    ])
    disk.assertExists(cardImage.slice(1))
    await saveBlocks(client, token, [{ id: saved.body().blocks[0].id, type: 'card', title: 'Map' }])
    disk.assertMissing(cardImage.slice(1))
    drive.restore()
  })
})

test.group('Link platforms: admin', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  const bluesky = { name: 'Bluesky', color: '#0085ff', group: 'social', domains: ['bsky.app'] }

  test('is reserved to admins', async ({ client }) => {
    const { token } = await createMember({ role: 'support' })

    const response = await client
      .post('/api/v1/admin/link-platforms')
      .bearerToken(token)
      .json(bluesky)

    response.assertStatus(403)
  })

  test('a type added by an admin can be used right away', async ({ client }) => {
    const admin = await createMember({ role: 'admin' })
    const created = await client
      .post('/api/v1/admin/link-platforms')
      .bearerToken(admin.token)
      .json(bluesky)
    created.assertStatus(201)
    const { token } = await createPage(client)

    const saved = await saveBlocks(client, token, [
      {
        type: 'link',
        items: [{ platformId: created.body().id, url: 'https://bsky.app/profile/nova' }],
      },
    ])
    const removal = await client
      .delete(`/api/v1/admin/link-platforms/${created.body().id}`)
      .bearerToken(admin.token)

    saved.assertStatus(200)
    removal.assertStatus(409)
  })

  test('rasterizes an SVG icon', async ({ client, assert }) => {
    const disk = drive.fake()
    const admin = await createMember({ role: 'admin' })
    const youtube = await platform('YouTube')
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>'
    )

    const response = await client
      .post(`/api/v1/admin/link-platforms/${youtube.id}/icon`)
      .bearerToken(admin.token)
      .file('icon', svg, { filename: 'youtube.svg', contentType: 'image/svg+xml' })

    response.assertStatus(200)
    assert.match(response.body().iconUrl, /^\/images\/link-platforms\/.+\.webp$/)
    disk.assertExists(response.body().iconUrl.slice(1))
    drive.restore()
  })

  test('refuses a second type with the same name', async ({ client }) => {
    const { token } = await createMember({ role: 'admin' })

    const response = await client
      .post('/api/v1/admin/link-platforms')
      .bearerToken(token)
      .json({ name: 'youtube', color: '#000000', group: 'video' })

    response.assertStatus(422)
  })
})

test.group('Link pages: YouTube block', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => {
    const realFetch = globalThis.fetch
    return () => {
      globalThis.fetch = realFetch
    }
  })

  function stubYoutube(channelId: string | null) {
    globalThis.fetch = async (input) => {
      const url = String(input)
      if (!channelId) return new Response('', { status: 404 })
      if (url.includes('/feeds/')) {
        return new Response(
          '<feed><title>Nova</title><entry><yt:videoId>abc</yt:videoId><title>Bed wars</title><published>2026-12-01T10:00:00+00:00</published></entry></feed>'
        )
      }
      return new Response(
        `<link rel="canonical" href="https://www.youtube.com/channel/${channelId}">`
      )
    }
  }

  const youtubeBlock = () => ({
    type: 'youtube',
    items: [{ url: `https://www.youtube.com/@${uid()}` }],
  })

  test('shows the latest videos of the channel', async ({ client, assert }) => {
    const { token, handle } = await createPage(client)
    stubYoutube(`UC${uid()}${uid()}ab`)

    const saved = await saveBlocks(client, token, [{ ...youtubeBlock(), latestOnly: true }])

    saved.assertStatus(200)
    const response = await client.get(`/api/v1/link-pages/${handle}`)
    const [block] = response.body().blocks
    assert.isTrue(block.latestOnly)
    assert.equal(block.youtube.name, 'Nova')
    assert.equal(block.youtube.videos[0].title, 'Bed wars')
  })

  test('keeps the compact display', async ({ client, assert }) => {
    const { token, handle } = await createPage(client)
    stubYoutube(`UC${uid()}${uid()}ab`)

    const saved = await saveBlocks(client, token, [
      { ...youtubeBlock(), compact: true },
      { type: 'section', title: 'Liens', compact: true },
    ])

    saved.assertStatus(200)
    const response = await client.get(`/api/v1/link-pages/${handle}`)
    assert.deepEqual(
      response.body().blocks.map((block: { compact: boolean }) => block.compact),
      [true, false]
    )
  })

  test('refuses an address without a channel', async ({ client }) => {
    const { token } = await createPage(client)
    stubYoutube(null)

    const response = await saveBlocks(client, token, [youtubeBlock()])

    response.assertStatus(422)
    response.assertBodyContains({ errors: [{ field: 'blocks.0.items.0.url' }] })
  })
})

test.group('Link pages: Twitch block', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function twitchBlock(url: string) {
    const twitch = await platform('Twitch')
    return { type: 'twitch', items: [{ platformId: twitch.id, url }] }
  }

  test('publishes the channel, with nothing live without credentials', async ({
    client,
    assert,
  }) => {
    const { token, handle } = await createPage(client)

    const saved = await saveBlocks(client, token, [
      await twitchBlock('https://www.twitch.tv/NovaBuilds'),
    ])
    saved.assertStatus(200)

    const published = await client.get(`/api/v1/link-pages/${handle}`)
    assert.deepInclude(published.body().blocks[0].twitch, {
      login: 'novabuilds',
      available: false,
      stream: null,
    })
  })

  test('refuses an address that is not a channel', async ({ client }) => {
    const { token } = await createPage(client)

    const response = await saveBlocks(client, token, [
      await twitchBlock('https://www.twitch.tv/videos/123'),
    ])

    response.assertStatus(422)
    response.assertBodyContains({ errors: [{ field: 'blocks.0.items.0.url' }] })
  })

  test('previews a channel for the editor', async ({ client }) => {
    const { token } = await createPage(client)

    const response = await client
      .get('/api/v1/account/link-page/twitch-channel')
      .qs({ url: 'https://twitch.tv/novabuilds' })
      .bearerToken(token)

    response.assertStatus(200)
    response.assertBodyContains({ login: 'novabuilds', available: false })
  })
})
