import vine from '@vinejs/vine'

const id = () => vine.number().withoutDecimals().positive()

export const LinkEventValidator = vine.compile(
  vine.object({
    type: vine.enum(['view', 'click']),
    src: vine.string().maxLength(200).optional(),
    blockId: id().optional(),
    itemId: id().optional(),
  })
)

export const LinkStatsValidator = vine.compile(
  vine.object({
    days: vine.number().withoutDecimals().min(0).max(365).optional(),
  })
)
