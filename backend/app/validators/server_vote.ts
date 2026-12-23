import vine from '@vinejs/vine'

// Autorise le préfixe « . » de Floodgate et les espaces des gamertags Bedrock.
const username = () =>
  vine
    .string()
    .trim()
    .regex(/^\.?[\w ]{3,16}$/)

export const ServerVoteCheckValidator = vine.compile(
  vine.object({
    username: username().optional().requiredIfMissing('ip'),
    ip: vine.string().trim().ipAddress().optional(),
  })
)

/**
 * Validateur d'un vote de serveur. `username` est un pseudo Minecraft non vérifié
 * auprès de Mojang (serveurs crack, Bedrock) ; `visitorId` est l'UUID anonyme du
 * visiteur tracké ; `acceptedTerms` doit valoir `true` (le contrôleur le refuse
 * sinon) ; `turnstileToken` est vérifié côté serveur
 * quand le captcha est activé.
 */
export const CreateServerVoteValidator = vine.compile(
  vine.object({
    username: username(),
    visitorId: vine.string().uuid(),
    acceptedTerms: vine.boolean(),
    turnstileToken: vine.string().optional(),
  })
)

/**
 * Query string de `vote-status`. `visitorId` doit être un UUID valide : la
 * colonne `visitors.uuid` est de type PG `uuid`, une valeur mal formée ferait
 * échouer la requête en 500 au lieu d'un 422.
 */
export const ServerVoteStatusValidator = vine.compile(
  vine.object({
    visitorId: vine.string().uuid().optional(),
    username: username().optional(),
  })
)
