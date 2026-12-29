import LinkPageException from '#exceptions/link_page_exception'
import LinkBlock from '#models/link_block'
import LinkHandle from '#models/link_handle'
import LinkItem from '#models/link_item'
import LinkPage from '#models/link_page'
import LinkPlatform from '#models/link_platform'
import Server from '#models/server'
import type User from '#models/user'
import FrontendCacheService from '#services/frontend_cache_service'
import ImageStorageService from '#services/image_storage_service'
import TwitchService, { twitchLogin } from '#services/twitch_service'
import WebRiskService from '#services/web_risk_service'
import YoutubeService, { YoutubeUnavailableError } from '#services/youtube_service'
import { checkLinkUrl } from '#utils/link_url'
import { channelPageUrl } from '#utils/youtube'
import type { LinkBlockInput } from '#validators/link_page'
import db from '@adonisjs/lucid/services/db'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import {
  COMPACTABLE_BLOCK_TYPES,
  HANDLE_PATTERN,
  LINK_ITEMS_PER_BLOCK,
  MAX_HANDLES_PER_PAGE,
  RESERVED_HANDLES,
} from '../constants/link_page.js'
import type { SupportedLocale } from '../constants/locales.js'

export type HandleProblem = 'invalid' | 'reserved' | 'taken'

type PageFields = Partial<
  Pick<
    LinkPage,
    'displayName' | 'bio' | 'avatarUrl' | 'locale' | 'theme' | 'accentColor' | 'listedInDirectory'
  >
> & { handle?: string; published?: boolean }

export default class LinkPageService {
  static async handleProblem(handle: string, pageId?: number): Promise<HandleProblem | null> {
    if (!HANDLE_PATTERN.test(handle)) return 'invalid'
    const owned = await LinkHandle.find(handle)
    if (owned) return owned.linkPageId === pageId ? null : 'taken'
    return RESERVED_HANDLES.has(handle.replace(/[-_]/g, '')) ? 'reserved' : null
  }

  static findByUser(userId: number) {
    return this.withContent(LinkPage.query().where('user_id', userId)).first()
  }

  static async findByHandle(handle: string) {
    const found = await LinkHandle.find(handle)
    if (!found) return null
    return this.withContent(LinkPage.query().where('id', found.linkPageId)).preload('user').first()
  }

  static async create(
    user: User,
    data: { handle: string; displayName: string; locale: SupportedLocale }
  ): Promise<void> {
    if (!user.verified) throw new LinkPageException(403, 'emailNotVerified')
    if (await LinkPage.findBy('userId', user.id)) {
      throw new LinkPageException(409, 'alreadyExists')
    }
    await this.assertHandleAvailable(data.handle)

    await this.uniqueHandleTransaction(async (trx) => {
      const page = await LinkPage.create(
        {
          userId: user.id,
          displayName: data.displayName,
          locale: data.locale,
          publishedAt: DateTime.now(),
        },
        { client: trx }
      )
      await LinkHandle.create(
        { handle: data.handle, linkPageId: page.id, isCurrent: true },
        { client: trx }
      )
    })
    await FrontendCacheService.revalidateLinkPages([data.handle])
  }

  static async update(page: LinkPage, { handle, published, ...fields }: PageFields) {
    if (fields.avatarUrl) this.assertOwnImage(page, fields.avatarUrl, 'avatarUrl')
    if (handle !== undefined) await this.rename(page, handle)

    const previousAvatar = page.avatarUrl
    page.merge(fields)
    if (published !== undefined) {
      page.publishedAt = published ? (page.publishedAt ?? DateTime.now()) : null
    }
    await page.save()
    await this.revalidate(page)

    if (previousAvatar && previousAvatar !== page.avatarUrl) {
      await this.deleteUnusedImages(page, [previousAvatar])
    }
  }

  static async delete(page: LinkPage): Promise<void> {
    // Deleting and recreating the page must not lift a suspension.
    if (page.suspendedAt) throw new LinkPageException(403, 'suspended')

    const blocks = await LinkBlock.query().where('link_page_id', page.id)
    const images = [page.avatarUrl, ...blocks.map((block) => block.imageUrl)]
    const handles = await this.handlesOf(page)
    await page.delete()
    await FrontendCacheService.revalidateLinkPages(handles)
    await Promise.all(
      images.filter((url) => url !== null).map((url) => ImageStorageService.deletePublicAsset(url))
    )
  }

  /**
   * Replaces the whole block list. Blocks and items sent with their `id` keep it, so their click
   * history follows them; the ones left out are archived rather than deleted.
   */
  static async saveBlocks(page: LinkPage, inputs: LinkBlockInput[]): Promise<void> {
    const existing = await LinkBlock.query()
      .where('link_page_id', page.id)
      .whereNull('archived_at')
      .preload('items', (items) => items.whereNull('archived_at'))
    const blocksById = new Map(existing.map((block) => [block.id, block]))
    const prepared = await this.prepareBlocks(page, inputs, blocksById)
    await this.assertSafeUrls(prepared)
    await this.resolveYoutubeChannels(prepared)
    const previousImages = existing.map((block) => block.imageUrl)

    await db.transaction(async (trx) => {
      const keptBlocks = new Set<number>()
      for (const [position, { block, attributes, items }] of prepared.entries()) {
        block.useTransaction(trx)
        await block.merge({ ...attributes, position }).save()
        keptBlocks.add(block.id)
        await this.saveItems(block, items, trx)
      }

      const removed = existing.filter((block) => !keptBlocks.has(block.id))
      for (const block of removed) {
        block.useTransaction(trx)
        block.archivedAt = DateTime.now()
        await block.save()
        await this.saveItems(block, [], trx)
      }

      page.useTransaction(trx)
      page.updatedAt = DateTime.now()
      await page.save()
    })
    await this.revalidate(page)

    await this.deleteUnusedImages(page, previousImages)
  }

  static async serialize(page: LinkPage) {
    return {
      displayName: page.displayName,
      bio: page.bio,
      avatarUrl: page.avatarUrl,
      locale: page.locale,
      theme: page.theme,
      accentColor: page.accentColor,
      handle: page.handles.find((handle) => handle.isCurrent)!.handle,
      blocks: await Promise.all(page.blocks.map((block) => this.serializeBlock(block))),
    }
  }

  static async serializeForOwner(page: LinkPage) {
    return {
      id: page.id,
      ...(await this.serialize(page)),
      previousHandles: page.handles
        .filter((handle) => !handle.isCurrent)
        .map((handle) => handle.handle),
      listedInDirectory: page.listedInDirectory,
      publishedAt: page.publishedAt,
      suspendedAt: page.suspendedAt,
      createdAt: page.createdAt,
      updatedAt: page.updatedAt,
    }
  }

  static async serializeForPublic(page: LinkPage) {
    const serialized = await this.serialize(page)
    return {
      ...serialized,
      createdAt: page.createdAt,
      updatedAt: page.updatedAt,
      blocks: serialized.blocks
        .filter((block) => block.visible && (block.type !== 'server' || block.server))
        .map(({ visible, serverId, ...block }) => block),
    }
  }

  static async youtubeChannel(channelId: string) {
    const feed = await YoutubeService.feed(channelId)
    return feed && { channelId, ...feed }
  }

  static async twitchChannel(url: string, field: string) {
    const login = twitchLogin(url)
    if (!login) throw new LinkPageException(422, 'twitch.invalid', field)
    const status = await TwitchService.status(login)
    if (!status) throw new LinkPageException(422, 'twitch.notFound', field)
    return status
  }

  private static async serializeBlock(block: LinkBlock) {
    const channelId = block.type === 'youtube' ? block.items[0]?.youtubeChannelId : null
    const login = block.type === 'twitch' ? twitchLogin(block.items[0]?.url ?? '') : null
    return {
      id: block.id,
      type: block.type,
      title: block.title,
      description: block.description,
      imageUrl: block.imageUrl,
      serverId: block.serverId,
      server: block.server
        ? {
            id: block.server.id,
            name: block.server.name,
            address: block.server.address,
            port: block.server.port,
            type: block.server.type,
            imageUrl: block.server.imageUrl,
            lastPlayerCount: block.server.lastPlayerCount,
            lastStatsAt: block.server.lastStatsAt,
          }
        : null,
      youtube: channelId ? await this.youtubeChannel(channelId) : null,
      twitch: login ? await TwitchService.status(login) : null,
      visible: block.visible,
      highlighted: block.highlighted,
      latestOnly: block.latestOnly,
      compact: block.compact,
      badge: block.badge,
      items: block.items.map((item) => ({
        id: item.id,
        label: item.label,
        url: item.url,
        platform: item.platform
          ? {
              id: item.platform.id,
              name: item.platform.name,
              iconUrl: item.platform.iconUrl,
              color: item.platform.color,
            }
          : null,
      })),
    }
  }

  private static withContent(query: ModelQueryBuilderContract<typeof LinkPage>) {
    return query.preload('handles').preload('blocks', (blocks) =>
      blocks
        .whereNull('archived_at')
        .orderBy('position')
        .preload('server')
        .preload('items', (items) =>
          items.whereNull('archived_at').orderBy('position').preload('platform')
        )
    )
  }

  private static async handlesOf(page: LinkPage): Promise<string[]> {
    const handles = await LinkHandle.query().where('link_page_id', page.id)
    return handles.map((owned) => owned.handle)
  }

  private static async revalidate(page: LinkPage) {
    await FrontendCacheService.revalidateLinkPages(await this.handlesOf(page))
  }

  private static async assertHandleAvailable(handle: string, pageId?: number) {
    const problem = await this.handleProblem(handle, pageId)
    if (problem) {
      const status = problem === 'taken' ? 409 : 422
      throw new LinkPageException(status, `handle.${problem}`, 'handle')
    }
  }

  private static async uniqueHandleTransaction(
    callback: (trx: TransactionClientContract) => Promise<void>
  ) {
    try {
      await db.transaction(callback)
    } catch (error) {
      // Two requests claiming the same handle at once: the unique index decides.
      if (error.code === '23505') throw new LinkPageException(409, 'handle.taken', 'handle')
      throw error
    }
  }

  private static async rename(page: LinkPage, handle: string) {
    const handles = await LinkHandle.query().where('link_page_id', page.id)
    if (handles.some((owned) => owned.isCurrent && owned.handle === handle)) return
    if (page.suspendedAt) throw new LinkPageException(403, 'suspended')
    await this.assertHandleAvailable(handle, page.id)

    const isNewHandle = !handles.some((owned) => owned.handle === handle)
    if (isNewHandle && handles.length >= MAX_HANDLES_PER_PAGE) {
      throw new LinkPageException(422, 'handle.limit', 'handle')
    }

    await this.uniqueHandleTransaction(async (trx) => {
      await trx.from('link_handles').where('link_page_id', page.id).update({ is_current: false })
      if (isNewHandle) {
        await LinkHandle.create({ handle, linkPageId: page.id, isCurrent: true }, { client: trx })
      } else {
        await trx.from('link_handles').where('handle', handle).update({ is_current: true })
      }
    })
  }

  private static async prepareBlocks(
    page: LinkPage,
    inputs: LinkBlockInput[],
    blocksById: Map<number, LinkBlock>
  ) {
    const allPlatforms = await LinkPlatform.all()
    const platforms = new Map(allPlatforms.map((platform) => [platform.id, platform]))
    const seenBlocks = new Set<number>()
    const prepared = []

    for (const [index, input] of inputs.entries()) {
      const field = `blocks.${index}`
      const current = input.id === undefined ? undefined : blocksById.get(input.id)
      if (input.id !== undefined && (!current || seenBlocks.has(input.id))) {
        throw new LinkPageException(422, 'unknownBlock', `${field}.id`)
      }
      if (input.id !== undefined) seenBlocks.add(input.id)

      const items = input.items ?? []
      const limits = LINK_ITEMS_PER_BLOCK[input.type]
      if (items.length < limits.min || items.length > limits.max) {
        throw new LinkPageException(422, 'itemCount', `${field}.items`)
      }
      if ((input.type === 'section' || input.type === 'card') && !input.title) {
        throw new LinkPageException(422, 'titleRequired', `${field}.title`)
      }
      if (input.imageUrl) this.assertOwnImage(page, input.imageUrl, `${field}.imageUrl`)

      const serverId = input.type === 'server' ? (input.serverId ?? null) : null
      // A server hidden since it was added must not block saving the rest of the page.
      if (input.type === 'server' && (!serverId || serverId !== current?.serverId)) {
        if (!serverId || !(await Server.find(serverId))) {
          throw new LinkPageException(422, 'unknownServer', `${field}.serverId`)
        }
      }

      const seenItems = new Set<number>()
      prepared.push({
        block: current ?? new LinkBlock().fill({ linkPageId: page.id }),
        attributes: {
          type: input.type,
          title: input.title ?? null,
          description: input.description ?? null,
          imageUrl: input.imageUrl ?? null,
          serverId,
          visible: input.visible ?? true,
          highlighted: input.highlighted ?? false,
          latestOnly: input.latestOnly ?? false,
          compact: COMPACTABLE_BLOCK_TYPES.includes(input.type) && (input.compact ?? false),
          badge: input.badge ?? null,
        },
        items: items.map((item, itemIndex) => {
          const itemField = `${field}.items.${itemIndex}`
          const currentItem = current?.items.find((candidate) => candidate.id === item.id)
          if (item.id !== undefined && (!currentItem || seenItems.has(item.id))) {
            throw new LinkPageException(422, 'unknownItem', `${itemField}.id`)
          }
          if (item.id !== undefined) seenItems.add(item.id)

          const platformId = item.platformId ?? null
          const platform = platformId === null ? null : platforms.get(platformId)
          const isKeptPlatform = currentItem?.linkPlatformId === platformId
          if (platform === undefined || (platform && !platform.enabled && !isKeptPlatform)) {
            throw new LinkPageException(422, 'unknownPlatform', `${itemField}.platformId`)
          }

          const check = checkLinkUrl(item.url, platform?.domains)
          if (!check.ok) {
            throw new LinkPageException(422, `url.${check.problem}`, `${itemField}.url`)
          }
          if (input.type === 'twitch' && !twitchLogin(check.url)) {
            throw new LinkPageException(422, 'twitch.invalid', `${itemField}.url`)
          }

          return {
            item: currentItem ?? new LinkItem(),
            attributes: {
              linkPlatformId: platformId,
              label: item.label ?? null,
              url: check.url,
              youtubeChannelId: null as string | null,
            },
            youtubeField: input.type === 'youtube' ? `${itemField}.url` : null,
          }
        }),
      })
    }

    return prepared
  }

  // Only what changed: the links already on the page are checked again every night.
  private static async assertSafeUrls(
    prepared: { items: { item: LinkItem; attributes: { url: string } }[] }[]
  ) {
    const changed = prepared.flatMap(({ items }, index) =>
      items.flatMap(({ item, attributes }, itemIndex) =>
        item.url === attributes.url
          ? []
          : [{ url: attributes.url, field: `blocks.${index}.items.${itemIndex}.url` }]
      )
    )
    const unsafe = await WebRiskService.unsafeAmong(changed.map((link) => link.url))
    const rejected = changed.find((link) => unsafe.has(link.url))
    if (rejected) throw new LinkPageException(422, 'url.unsafe', rejected.field)
  }

  private static async resolveYoutubeChannels(
    prepared: {
      items: {
        item: LinkItem
        attributes: { url: string; youtubeChannelId: string | null }
        youtubeField: string | null
      }[]
    }[]
  ) {
    for (const { item, attributes, youtubeField } of prepared.flatMap((block) => block.items)) {
      if (!youtubeField) continue
      const isUnchanged = item.url === attributes.url && item.youtubeChannelId
      attributes.youtubeChannelId = isUnchanged
        ? item.youtubeChannelId
        : await this.findYoutubeChannelId(attributes.url, youtubeField)
    }
  }

  static async findYoutubeChannelId(url: string, field: string): Promise<string> {
    const channelUrl = channelPageUrl(url)
    if (!channelUrl) throw new LinkPageException(422, 'youtube.invalid', field)
    try {
      const channelId = await YoutubeService.resolveChannelId(channelUrl)
      if (!channelId) throw new LinkPageException(422, 'youtube.notFound', field)
      return channelId
    } catch (error) {
      if (!(error instanceof YoutubeUnavailableError)) throw error
      throw new LinkPageException(422, 'youtube.unavailable', field)
    }
  }

  private static async saveItems(
    block: LinkBlock,
    items: { item: LinkItem; attributes: Partial<LinkItem> }[],
    trx: TransactionClientContract
  ) {
    const keptItems = new Set<number>()
    for (const [position, { item, attributes }] of items.entries()) {
      item.useTransaction(trx)
      await item.merge({ ...attributes, linkBlockId: block.id, position }).save()
      keptItems.add(item.id)
    }

    await trx
      .from('link_items')
      .where('link_block_id', block.id)
      .whereNotIn('id', [...keptItems])
      .whereNull('archived_at')
      .update({ archived_at: new Date() })
  }

  private static assertOwnImage(page: LinkPage, url: string, field: string) {
    const ownImage = new RegExp(`^/images/links/${page.id}-[0-9a-f-]{36}\\.webp$`)
    if (!ownImage.test(url)) throw new LinkPageException(422, 'unknownImage', field)
  }

  private static async deleteUnusedImages(page: LinkPage, candidates: (string | null)[]) {
    const blocks = await LinkBlock.query().where('link_page_id', page.id).whereNull('archived_at')
    const used = new Set([page.avatarUrl, ...blocks.map((block) => block.imageUrl)])
    const unused = new Set(candidates.filter((url) => url !== null && !used.has(url)))
    await Promise.all([...unused].map((url) => ImageStorageService.deletePublicAsset(url!)))
  }
}
