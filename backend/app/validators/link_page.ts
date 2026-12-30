import vine from '@vinejs/vine'
import { LINK_BLOCK_TYPES, LINK_PAGE_THEMES, MAX_BLOCKS_PER_PAGE } from '../constants/link_page.js'
import { SUPPORTED_LOCALES } from '../constants/locales.js'
import { MAX_LINK_URL_LENGTH } from '../utils/link_url.js'

const handle = vine.string().trim().toLowerCase().maxLength(30)
const displayName = vine.string().trim().minLength(1).maxLength(60)
const locale = vine.enum(SUPPORTED_LOCALES)
const text = (max: number) => vine.string().trim().maxLength(max).nullable().optional()
const id = () => vine.number().withoutDecimals().positive()

export const CreateLinkPageValidator = vine.compile(
  vine.object({
    handle,
    displayName,
    locale: locale.optional(),
  })
)

export const UpdateLinkPageValidator = vine.compile(
  vine.object({
    handle: handle.clone().optional(),
    displayName: displayName.clone().optional(),
    bio: text(300),
    avatarUrl: text(255),
    locale: locale.clone().optional(),
    theme: vine.enum(LINK_PAGE_THEMES).optional(),
    accentColor: vine
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .nullable()
      .optional(),
    listedInDirectory: vine.boolean().optional(),
    published: vine.boolean().optional(),
  })
)

export const SaveLinkBlocksValidator = vine.compile(
  vine.object({
    blocks: vine
      .array(
        vine.object({
          id: id().optional(),
          type: vine.enum(LINK_BLOCK_TYPES),
          title: text(80),
          description: text(200),
          imageUrl: text(255),
          serverId: id().nullable().optional(),
          visible: vine.boolean().optional(),
          highlighted: vine.boolean().optional(),
          latestOnly: vine.boolean().optional(),
          compact: vine.boolean().optional(),
          badge: text(20),
          items: vine
            .array(
              vine.object({
                id: id().optional(),
                platformId: id().nullable().optional(),
                label: text(60),
                url: vine.string().trim().maxLength(MAX_LINK_URL_LENGTH),
              })
            )
            .optional(),
        })
      )
      .maxLength(MAX_BLOCKS_PER_PAGE),
  })
)

export type LinkBlockInput = Awaited<
  ReturnType<typeof SaveLinkBlocksValidator.validate>
>['blocks'][number]

export const YoutubeChannelValidator = vine.create({
  url: vine.string().trim().maxLength(MAX_LINK_URL_LENGTH),
})

export const TwitchChannelValidator = vine.create({
  url: vine.string().trim().maxLength(MAX_LINK_URL_LENGTH),
})

export const LinkDirectoryValidator = vine.create({
  serverId: vine.number().positive().withoutDecimals().optional(),
  limit: vine.number().positive().withoutDecimals().max(50).optional(),
})
