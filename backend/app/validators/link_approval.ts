import vine from '@vinejs/vine'
import { MAX_LINK_URL_LENGTH } from '#utils/link_url'

export const CreateLinkApprovalValidator = vine.compile(
  vine.object({
    url: vine.string().trim().maxLength(MAX_LINK_URL_LENGTH),
  })
)
