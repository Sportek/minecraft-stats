import { publicHostField } from '#validators/helpers'
import vine from '@vinejs/vine'

export const UpdateVoteRewardValidator = vine.compile(
  vine.object({
    webhookUrl: vine
      .string()
      .trim()
      .url({ protocols: ['https'], require_protocol: true })
      .maxLength(500)
      .nullable(),
    votifierHost: publicHostField().maxLength(253).nullable(),
    votifierPort: vine.number().withoutDecimals().range([1, 65_535]).nullable(),
    votifierToken: vine.string().trim().minLength(8).maxLength(200).optional(),
    regenerateSecret: vine.boolean().optional(),
  })
)
