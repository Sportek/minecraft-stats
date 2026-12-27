import LinkItem from '#models/link_item'
import LinkPlatform from '#models/link_platform'
import ImageStorageService from '#services/image_storage_service'
import LinkPageException from '#exceptions/link_page_exception'
import { readUploadedImage } from '#utils/uploaded_image'
import { CreateLinkPlatformValidator, UpdateLinkPlatformValidator } from '#validators/link_platform'
import type { HttpContext } from '@adonisjs/core/http'

export default class LinkPlatformsController {
  /**
   * @index
   * @operationId listLinkPlatforms
   * @tag LINK PAGES
   * @summary List the link types a page can use
   * @responseBody 200 - [{"id": 1, "name": "YouTube", "iconUrl": "", "color": "#ff0033", "group": "video", "domains": ["youtube.com", "youtu.be"], "urlExample": "https://youtube.com/@name", "position": 0, "enabled": true}]
   */
  async index() {
    return this.ordered().where('enabled', true)
  }

  /**
   * @adminIndex
   * @operationId adminListLinkPlatforms
   * @tag ADMIN
   * @summary List every link type, disabled ones included (admin)
   * @responseBody 200 - [{"id": 1, "name": "YouTube", "color": "#ff0033", "group": "video", "enabled": true}]
   */
  async adminIndex() {
    return this.ordered()
  }

  /**
   * @store
   * @operationId adminCreateLinkPlatform
   * @tag ADMIN
   * @summary Add a link type (admin)
   * @description An empty `domains` list accepts any domain.
   * @requestBody <CreateLinkPlatformValidator>
   * @responseBody 201 - {"id": 10, "name": "Bluesky", "color": "#0085ff", "group": "social", "domains": ["bsky.app"]}
   * @responseBody 422 - {"errors": [{"message": "A link type already has this name", "field": "name"}]}
   */
  async store({ request, response }: HttpContext) {
    const data = await request.validateUsing(CreateLinkPlatformValidator)
    await this.assertNameIsFree(data.name)
    const platform = await LinkPlatform.create({ domains: [], enabled: true, ...data })
    return response.created(platform)
  }

  /**
   * @update
   * @operationId adminUpdateLinkPlatform
   * @tag ADMIN
   * @summary Edit or disable a link type (admin)
   * @description A disabled type can no longer be picked, but existing links keep working.
   * @paramPath id - The link type id - @type(number) @example(1) @required
   * @requestBody <UpdateLinkPlatformValidator>
   * @responseBody 200 - {"id": 1, "name": "YouTube", "enabled": false}
   * @responseBody 404 - {"message": "Row not found"}
   */
  async update({ params, request }: HttpContext) {
    const platform = await LinkPlatform.findOrFail(params.id)
    const data = await request.validateUsing(UpdateLinkPlatformValidator)
    if (data.name) await this.assertNameIsFree(data.name, platform.id)
    return platform.merge(data).save()
  }

  /**
   * @updateIcon
   * @operationId adminUpdateLinkPlatformIcon
   * @tag ADMIN
   * @summary Upload the icon of a link type (admin)
   * @description Multipart field `icon` (`svg`, `png` or `webp`, 512 KB max), rasterized to WebP.
   * @paramPath id - The link type id - @type(number) @example(1) @required
   * @requestFormDataBody {"icon": {"type": "string", "format": "binary"}}
   * @responseBody 200 - {"id": 1, "name": "YouTube", "iconUrl": "/images/link-platforms/3f1c2c5e.webp"}
   * @responseBody 400 - {"error": "No image provided"}
   * @responseBody 404 - {"message": "Row not found"}
   */
  async updateIcon({ params, request, response, i18n }: HttpContext) {
    const platform = await LinkPlatform.findOrFail(params.id)
    const upload = await readUploadedImage(
      request.file('icon', { size: '512kb', extnames: ['svg', 'png', 'webp'] })
    )
    if (!upload.ok) {
      if (upload.reason === 'missing') {
        return response.badRequest({ error: i18n.t('messages.servers.noImageProvided') })
      }
      return response.badRequest({
        error: upload.errors ?? i18n.t('messages.servers.invalidUpload'),
      })
    }

    const previousIcon = platform.iconUrl
    platform.iconUrl = await ImageStorageService.storeLinkPlatformIcon(upload.buffer)
    await platform.save()
    if (previousIcon) await ImageStorageService.deletePublicAsset(previousIcon)
    return platform
  }

  /**
   * @destroy
   * @operationId adminDeleteLinkPlatform
   * @tag ADMIN
   * @summary Delete an unused link type (admin)
   * @paramPath id - The link type id - @type(number) @example(1) @required
   * @responseBody 204 - {}
   * @responseBody 404 - {"message": "Row not found"}
   * @responseBody 409 - {"errors": [{"message": "Links use this type: disable it instead"}]}
   */
  async destroy({ params, response }: HttpContext) {
    const platform = await LinkPlatform.findOrFail(params.id)
    const usage = await LinkItem.query()
      .where('link_platform_id', platform.id)
      .whereNull('archived_at')
      .first()
    if (usage) throw new LinkPageException(409, 'platformInUse')

    await platform.delete()
    if (platform.iconUrl) await ImageStorageService.deletePublicAsset(platform.iconUrl)
    return response.noContent()
  }

  private ordered() {
    return LinkPlatform.query().orderBy('position').orderBy('id')
  }

  private async assertNameIsFree(name: string, exceptId = 0) {
    const taken = await LinkPlatform.query()
      .whereRaw('lower(name) = ?', [name.toLowerCase()])
      .whereNot('id', exceptId)
      .first()
    if (taken) throw new LinkPageException(422, 'platformNameTaken', 'name')
  }
}
