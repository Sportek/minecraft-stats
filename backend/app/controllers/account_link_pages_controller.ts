import LinkPageException from '#exceptions/link_page_exception'
import LinkPageService from '#services/link_page_service'
import LinkStatsService from '#services/link_stats_service'
import { LinkStatsValidator } from '#validators/link_stats'
import ImageStorageService from '#services/image_storage_service'
import { readUploadedImage } from '#utils/uploaded_image'
import {
  CreateLinkPageValidator,
  SaveLinkBlocksValidator,
  TwitchChannelValidator,
  UpdateLinkPageValidator,
  YoutubeChannelValidator,
} from '#validators/link_page'
import type { HttpContext } from '@adonisjs/core/http'
import { resolveLocale } from '../constants/locales.js'

export default class AccountLinkPagesController {
  /**
   * @show
   * @operationId getMyLinkPage
   * @tag LINK PAGES
   * @summary Get the authenticated user's link page
   * @responseBody 200 - {"id": 1, "handle": "novabuilds", "previousHandles": [], "displayName": "NovaBuilds", "blocks": []}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   * @responseBody 404 - {"errors": [{"message": "Page not found"}]}
   */
  async show({ auth }: HttpContext) {
    return LinkPageService.serializeForOwner(await this.ownPage(auth.getUserOrFail().id))
  }

  /**
   * @store
   * @operationId createMyLinkPage
   * @tag LINK PAGES
   * @summary Create the authenticated user's link page
   * @description One page per account, verified email required. The handle is 3 to 30 characters among letters, digits, `-` and `_`.
   * @requestBody <CreateLinkPageValidator>
   * @responseBody 201 - {"id": 1, "handle": "novabuilds", "previousHandles": [], "displayName": "NovaBuilds", "blocks": []}
   * @responseBody 403 - {"errors": [{"message": "Verify your email address first"}]}
   * @responseBody 409 - {"errors": [{"message": "This name is already taken", "field": "handle"}]}
   * @responseBody 422 - {"errors": [{"message": "This name is reserved", "field": "handle"}]}
   */
  async store({ auth, request, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const data = await request.validateUsing(CreateLinkPageValidator)
    await LinkPageService.create(user, {
      ...data,
      locale: data.locale ?? user.locale ?? resolveLocale(request.language(['fr', 'en', 'es'])),
    })
    return response.created(await LinkPageService.serializeForOwner(await this.ownPage(user.id)))
  }

  /**
   * @update
   * @operationId updateMyLinkPage
   * @tag LINK PAGES
   * @summary Update the settings of the authenticated user's link page
   * @description Changing `handle` keeps the previous one, which redirects to the new one. A page can own 3 handles at most.
   * @requestBody <UpdateLinkPageValidator>
   * @responseBody 200 - {"id": 1, "handle": "novabuilds", "previousHandles": ["nova"], "displayName": "NovaBuilds", "blocks": []}
   * @responseBody 404 - {"errors": [{"message": "Page not found"}]}
   * @responseBody 422 - {"errors": [{"message": "Unknown image", "field": "avatarUrl"}]}
   */
  async update({ auth, request }: HttpContext) {
    const userId = auth.getUserOrFail().id
    const page = await this.ownPage(userId)
    const data = await request.validateUsing(UpdateLinkPageValidator)
    await LinkPageService.update(page, data)
    return LinkPageService.serializeForOwner(await this.ownPage(userId))
  }

  /**
   * @destroy
   * @operationId deleteMyLinkPage
   * @tag LINK PAGES
   * @summary Delete the authenticated user's link page and free its handles
   * @responseBody 204 - {}
   * @responseBody 403 - {"errors": [{"message": "This page is suspended"}]}
   * @responseBody 404 - {"errors": [{"message": "Page not found"}]}
   */
  async destroy({ auth, response }: HttpContext) {
    await LinkPageService.delete(await this.ownPage(auth.getUserOrFail().id))
    return response.noContent()
  }

  /**
   * @saveBlocks
   * @operationId saveMyLinkPageBlocks
   * @tag LINK PAGES
   * @summary Save the whole block list of the authenticated user's link page
   * @description The list order is the display order. Send the `id` of existing blocks and items to keep their click history; the ones left out are removed. Links must be `https` or `mailto`.
   * @requestBody {"blocks": [{"type": "section", "title": "My channels"}, {"type": "link", "title": "YouTube channel", "items": [{"platformId": 1, "url": "https://youtube.com/@novabuilds"}]}]}
   * @responseBody 200 - {"id": 1, "handle": "novabuilds", "blocks": []}
   * @responseBody 404 - {"errors": [{"message": "Page not found"}]}
   * @responseBody 422 - {"errors": [{"message": "Link shorteners are not allowed", "field": "blocks.1.items.0.url"}]}
   */
  async saveBlocks({ auth, request }: HttpContext) {
    const userId = auth.getUserOrFail().id
    const page = await this.ownPage(userId)
    const { blocks } = await request.validateUsing(SaveLinkBlocksValidator)
    await LinkPageService.saveBlocks(page, blocks)
    return LinkPageService.serializeForOwner(await this.ownPage(userId))
  }

  /**
   * @uploadImage
   * @operationId uploadMyLinkPageImage
   * @tag LINK PAGES
   * @summary Upload an image for the authenticated user's link page
   * @description Multipart field `image`, 2 MB max. Returns the path to use as `avatarUrl` or as a block `imageUrl`.
   * @requestFormDataBody {"image": {"type": "string", "format": "binary"}}
   * @responseBody 201 - {"url": "/images/links/1-3f1c2c5e-8b7d-4f1a-9b6e-1d8a0c2e3f44.webp"}
   * @responseBody 400 - {"error": "No image provided"}
   * @responseBody 404 - {"errors": [{"message": "Page not found"}]}
   */
  async uploadImage({ auth, request, response, i18n }: HttpContext) {
    const page = await this.ownPage(auth.getUserOrFail().id)
    const upload = await readUploadedImage(
      request.file('image', { size: '2mb', extnames: ['jpg', 'jpeg', 'png', 'webp', 'gif'] })
    )
    if (!upload.ok) {
      if (upload.reason === 'missing') {
        return response.badRequest({ error: i18n.t('messages.servers.noImageProvided') })
      }
      return response.badRequest({
        error: upload.errors ?? i18n.t('messages.servers.invalidUpload'),
      })
    }
    return response.created({
      url: await ImageStorageService.storeLinkImage(page.id, upload.buffer),
    })
  }

  /**
   * @youtubeChannel
   * @operationId findMyYoutubeChannel
   * @tag LINK PAGES
   * @summary Find a YouTube channel and its latest videos, to preview a `youtube` block
   * @paramQuery url - Channel address - @type(string) @example(https://www.youtube.com/@novabuilds) @required
   * @responseBody 200 - {"channelId": "UC_x5XG1OV2P6uZZ5FSM9Ttw", "name": "NovaBuilds", "videos": [{"id": "", "title": "", "url": "", "publishedAt": "", "views": 120}]}
   * @responseBody 422 - {"errors": [{"message": "No YouTube channel found at this address", "field": "url"}]}
   */
  async youtubeChannel({ request }: HttpContext) {
    const { url } = await request.validateUsing(YoutubeChannelValidator)
    const channelId = await LinkPageService.findYoutubeChannelId(url, 'url')
    const channel = await LinkPageService.youtubeChannel(channelId)
    if (!channel) throw new LinkPageException(422, 'youtube.unavailable', 'url')
    return channel
  }

  /**
   * @twitchChannel
   * @operationId findMyTwitchChannel
   * @tag LINK PAGES
   * @summary Find a Twitch channel and its current stream, to preview a `twitch` block
   * @paramQuery url - Channel address - @type(string) @example(https://www.twitch.tv/novabuilds) @required
   * @responseBody 200 - {"login": "novabuilds", "name": "NovaBuilds", "avatarUrl": "", "available": true, "stream": {"title": "", "game": "Minecraft", "viewers": 42, "startedAt": "", "thumbnailUrl": ""}, "lastVideo": {}}
   * @responseBody 422 - {"errors": [{"message": "No Twitch channel found at this address", "field": "url"}]}
   */
  async twitchChannel({ request }: HttpContext) {
    const { url } = await request.validateUsing(TwitchChannelValidator)
    return LinkPageService.twitchChannel(url, 'url')
  }

  /**
   * @stats
   * @operationId getMyLinkPageStats
   * @tag LINK PAGES
   * @summary Views and clicks of the authenticated user's link page
   * @paramQuery days - Number of days up to today, 0 for everything. Defaults to 30. - @type(number) @example(30)
   * @responseBody 200 - {"totals": {"views": 120, "clicks": 48}, "previous": {"views": 90, "clicks": 30}, "series": [{"date": "2026-12-01", "views": 12, "clicks": 5}], "sources": [{"value": "youtube", "views": 60, "clicks": 30}], "countries": [{"value": "FR", "views": 70, "clicks": 25}], "devices": [{"value": "mobile", "views": 90, "clicks": 40}], "links": [{"blockId": 1, "itemId": 1, "label": "YouTube channel", "context": "", "clicks": 30}]}
   * @responseBody 404 - {"errors": [{"message": "Page not found"}]}
   */
  async stats({ auth, request }: HttpContext) {
    const page = await this.ownPage(auth.getUserOrFail().id)
    const { days } = await request.validateUsing(LinkStatsValidator)
    return LinkStatsService.summary(page, days ?? 30)
  }

  private async ownPage(userId: number) {
    const page = await LinkPageService.findByUser(userId)
    if (!page) throw new LinkPageException(404, 'notFound')
    return page
  }
}
