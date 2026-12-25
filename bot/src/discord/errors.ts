import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'

const MISSING_CODES: (number | string)[] = [
  RESTJSONErrorCodes.UnknownChannel,
  RESTJSONErrorCodes.UnknownMessage,
]

export const isMissing = (error: unknown) =>
  error instanceof DiscordAPIError && MISSING_CODES.includes(error.code)
