import vine from '@vinejs/vine'

const day = () => vine.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const AdminVoteDayValidator = vine.compile(
  vine.object({
    serverId: vine.number().positive(),
    day: day(),
  })
)

export const ModerateVotesValidator = vine.compile(
  vine.object({
    serverId: vine.number().positive(),
    day: day(),
    network: vine.string().fixedLength(64).optional(),
    voteIds: vine.array(vine.number().positive()).minLength(1).maxLength(500).optional(),
    invalidated: vine.boolean(),
  })
)
