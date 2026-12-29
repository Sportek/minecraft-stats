import vine from '@vinejs/vine'

export const FeatureLinkPageValidator = vine.compile(
  vine.object({
    handle: vine.string().trim().maxLength(30),
  })
)
