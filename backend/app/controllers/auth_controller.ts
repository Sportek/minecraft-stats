import ProviderLinkNotification from '#mails/provider_link_notification'
import ResetPasswordNotification from '#mails/reset_password_notification'
import VerifyENotification from '#mails/verify_e_notification'
import User from '#models/user'
import UserProvider from '#models/user_provider'
import BlacklistService from '#services/blacklist_service'
import ImageStorageService from '#services/image_storage_service'
import ProviderAccountService from '#services/provider_account_service'
import TurnstileService from '#services/turnstile_service'
import env from '#start/env'
import {
  ChangePasswordValidator,
  ChangeUsernameValidator,
  CreateUserValidator,
  ForgotPasswordValidator,
  LoginUserValidator,
  ResetPasswordValidator,
  SetPasswordValidator,
  UpdateLocaleValidator,
  VerifyEmailValidator,
} from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import mail from '@adonisjs/mail/services/main'
import jwt from 'jsonwebtoken'
import { DateTime } from 'luxon'
import { createHash, randomBytes } from 'node:crypto'
import { readUploadedImage } from '#utils/uploaded_image'
import { SUPPORTED_LOCALES, type SupportedLocale } from '../constants/locales.js'

const PROVIDER_NAMES = { google: 'Google', discord: 'Discord' } as const

export default class AuthController {
  /**
   * @login
   * @operationId login
   * @tag AUTH
   * @summary Login with email and password
   * @description Authenticates a user using email and password credentials. Returns the user object and a newly created access token on success. Rejects unverified accounts and accounts without a password (created via OAuth and never given one).
   * @requestBody <LoginUserValidator>
   * @responseBody 200 - {"user": {"id": 1, "username": "player", "verified": true, "provider": "", "role": "user", "avatarUrl": "", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}, "accessToken": {"type": "bearer", "token": "oat_...", "expiresAt": "2026-06-27T12:00:00.000Z"}}
   * @responseBody 400 - {"message": "Captcha verification failed"}
   * @responseBody 400 - {"message": "Email not verified"}
   * @responseBody 400 - {"message": "You are using a third-party provider"}
   * @responseBody 400 - {"errors": [{"message": "Invalid user credentials"}]}
   * @responseBody 422 - {"errors": [{"message": "The email field must be a valid email address", "rule": "email", "field": "email"}]}
   */
  async login({ request, response, i18n }: HttpContext) {
    if (!(await TurnstileService.verify(request.input('turnstileToken'), request.ip()))) {
      return response.badRequest({ message: i18n.t('messages.auth.captchaFailed') })
    }
    const data = await request.validateUsing(LoginUserValidator)
    const user = await User.verifyCredentials(data.email, data.password)
    if (!user.verified)
      return response.badRequest({ message: i18n.t('messages.auth.emailNotVerified') })
    if (!user.hasPassword)
      return response.badRequest({ message: i18n.t('messages.auth.usingThirdPartyProvider') })
    if (user.blacklistedAt)
      return response.forbidden({ message: i18n.t('messages.auth.accountBlacklisted') })
    return {
      user,
      accessToken: await User.accessTokens.create(user),
    }
  }

  /**
   * @verifyEmail
   * @operationId verifyEmail
   * @tag AUTH
   * @summary Verify a user's email address
   * @description Validates a JWT verification token previously sent by email, marks the matching user as verified, and clears the stored verification token and its expiry.
   * @requestBody <VerifyEmailValidator>
   * @responseBody 200 - {"id": 1, "username": "player", "verified": true, "provider": "", "role": "user", "avatarUrl": "", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}
   * @responseBody 404 - {"message": "User not found"}
   * @responseBody 400 - {"message": "Email already verified"}
   * @responseBody 400 - {"message": "Invalid verification token"}
   * @responseBody 400 - {"message": "Verification token expired"}
   * @responseBody 422 - {"errors": [{"message": "The token field must be defined", "rule": "required", "field": "token"}]}
   */
  async verifyEmail({ request, response, i18n }: HttpContext) {
    const data = request.only(['token'])
    const validatedUserData = await VerifyEmailValidator.validate(data)
    const jwtToken = jwt.verify(validatedUserData.token, env.get('APP_KEY')) as {
      email: string
      verificationToken: string
    }
    const user = await User.findBy('email', jwtToken.email)
    if (!user) return response.notFound({ message: i18n.t('messages.auth.userNotFound') })
    if (user.verified)
      return response.badRequest({ message: i18n.t('messages.auth.emailAlreadyVerified') })
    if (user.verificationToken !== jwtToken.verificationToken)
      return response.badRequest({ message: i18n.t('messages.auth.invalidVerificationToken') })
    if (user.verificationTokenExpires && user.verificationTokenExpires < DateTime.now())
      return response.badRequest({ message: i18n.t('messages.auth.verificationTokenExpired') })
    user.verificationToken = null
    user.verified = true
    user.verificationTokenExpires = null
    await user.save()
    return response.ok(user)
  }

  /**
   * @forgotPassword
   * @operationId forgotPassword
   * @tag AUTH
   * @summary Request a password reset email
   * @description Sends a password reset link to the account matching the given email, when one exists. To prevent account enumeration the endpoint always returns the same 200 response whether or not an account was found. A reset link is only sent for verified accounts that have a password; the emailed token is high-entropy and only its hash is stored server-side, expiring after 1 hour.
   * @requestBody <ForgotPasswordValidator>
   * @responseBody 200 - {"message": "If an account matches this email, a password reset link has been sent."}
   * @responseBody 400 - {"message": "Captcha verification failed"}
   * @responseBody 422 - {"errors": [{"message": "The email field must be a valid email address", "rule": "email", "field": "email"}]}
   */
  async forgotPassword({ request, response, i18n }: HttpContext) {
    if (!(await TurnstileService.verify(request.input('turnstileToken'), request.ip()))) {
      return response.badRequest({ message: i18n.t('messages.auth.captchaFailed') })
    }
    const { email } = await ForgotPasswordValidator.validate(request.only(['email']))
    const user = await User.findBy('email', email)

    // Anti-énumération : la réponse est toujours identique. On n'envoie le mail que
    // pour un compte vérifié qui a un mot de passe.
    if (user?.verified && user.hasPassword) {
      // Token brut fort envoyé par mail ; seul son hash SHA-256 est persisté, donc
      // une fuite de la table ne permet pas de forger un reset. Valide 1h.
      const rawToken = randomBytes(32).toString('base64url')
      user.passwordResetToken = createHash('sha256').update(rawToken).digest('hex')
      user.passwordResetTokenExpires = DateTime.now().plus({ hours: 1 })
      await user.save()
      await mail.sendLater(
        new ResetPasswordNotification(user, rawToken, user.locale ?? i18n.locale)
      )
    }

    return response.ok({ message: i18n.t('messages.auth.passwordResetSent') })
  }

  /**
   * @resetPassword
   * @operationId resetPassword
   * @tag AUTH
   * @summary Reset a password using an emailed token
   * @description Validates the reset token from the emailed link (matched against the stored hash and its 1-hour expiry), sets the new password, clears the token so it cannot be reused, and revokes every existing session of the account. Invalid and expired tokens return the same generic error to avoid leaking token state.
   * @requestBody <ResetPasswordValidator>
   * @responseBody 200 - {"message": "Your password has been reset. You can now sign in."}
   * @responseBody 400 - {"message": "This password reset link is invalid or has expired."}
   * @responseBody 422 - {"errors": [{"message": "The password field must have at least 8 characters", "rule": "minLength", "field": "password"}]}
   */
  async resetPassword({ request, response, i18n }: HttpContext) {
    const { token, password } = await ResetPasswordValidator.validate(
      request.only(['token', 'password'])
    )

    const tokenHash = createHash('sha256').update(token).digest('hex')
    const user = await User.findBy('password_reset_token', tokenHash)

    // Message unique pour token inconnu OU expiré : on ne distingue pas les deux.
    if (!user?.passwordResetTokenExpires || user.passwordResetTokenExpires < DateTime.now()) {
      return response.badRequest({ message: i18n.t('messages.auth.invalidResetToken') })
    }

    user.password = password
    user.hasPassword = true
    user.passwordResetToken = null
    user.passwordResetTokenExpires = null
    await user.save()

    // Un reset invalide tous les accès précédents (sécurité en cas de compromission).
    const tokens = await User.accessTokens.all(user)
    await Promise.all(
      tokens.map((accessToken) => User.accessTokens.delete(user, accessToken.identifier))
    )

    return response.ok({ message: i18n.t('messages.auth.passwordResetSuccess') })
  }

  /**
   * @register
   * @operationId register
   * @tag AUTH
   * @summary Register a new user account
   * @description Creates a new user (unverified), generates a JWT email verification token and queues a verification email via the mail service. Returns the created user. The account remains unverified until verifyEmail is called.
   * @requestBody <CreateUserValidator>
   * @responseBody 200 - {"id": 1, "username": "player", "verified": false, "provider": "", "role": "user", "avatarUrl": "", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}
   * @responseBody 400 - {"message": "Captcha verification failed"}
   * @responseBody 400 - {"message": "Email already registered"}
   * @responseBody 400 - {"message": "This username is already taken"}
   * @responseBody 422 - {"errors": [{"message": "The email field must be a valid email address", "rule": "email", "field": "email"}]}
   */
  async register({ request, response, i18n }: HttpContext) {
    if (!(await TurnstileService.verify(request.input('turnstileToken'), request.ip()))) {
      return response.badRequest({ message: i18n.t('messages.auth.captchaFailed') })
    }
    const data = request.only(['username', 'email', 'password'])
    const validatedUserData = await CreateUserValidator.validate(data)

    const ipHash = BlacklistService.ipHash(request)
    if (await BlacklistService.isEmailOrIpBlacklisted({ email: validatedUserData.email, ipHash })) {
      return response.forbidden({ message: i18n.t('messages.auth.accountBlacklisted') })
    }

    const user = await User.findBy('email', validatedUserData.email)
    if (user)
      return response.badRequest({ message: i18n.t('messages.auth.emailAlreadyRegistered') })
    if (await User.isUsernameTaken(validatedUserData.username))
      return response.badRequest({ message: i18n.t('messages.auth.usernameTaken') })
    const newUser = await User.create({
      ...validatedUserData,
      locale: request.language([...SUPPORTED_LOCALES]) as SupportedLocale | null,
    })
    const jwtToken = jwt.sign(
      { email: newUser.email, verificationToken: newUser.verificationToken },
      env.get('APP_KEY')
    )
    await mail.sendLater(new VerifyENotification(newUser, jwtToken, newUser.locale ?? i18n.locale))
    return response.ok(newUser)
  }

  /**
   * @retrieveUser
   * @operationId getCurrentUser
   * @tag AUTH
   * @summary Get the currently authenticated user
   * @description Returns the user record associated with the bearer access token provided in the Authorization header. Requires authentication.
   * @responseBody 200 - {"user": {"id": 1, "username": "player", "email": "player@example.com", "verified": true, "provider": "", "role": "user", "avatarUrl": "", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   */
  async retrieveUser({ response, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    // `email` is `serializeAs: null` on the User model, so it is never included
    // in any public response (server.user, post authors, admin user lists…).
    // We re-attach it here only: /me is behind auth middleware and returns the
    // requester's OWN record, so an email can only ever reach its owner.
    return response.ok({ user: user.serializeForOwner() })
  }

  /**
   * @changePassword
   * @operationId changePassword
   * @tag AUTH
   * @summary Change the authenticated user's password
   * @description Updates the password of the currently authenticated user after verifying the old password. Requires authentication and a verified email. Accounts without a password must use setPassword instead.
   * @requestBody <ChangePasswordValidator>
   * @responseBody 200 - {"id": 1, "username": "player", "verified": true, "provider": "", "role": "user", "avatarUrl": "", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}
   * @responseBody 404 - {"message": "User not found"}
   * @responseBody 400 - {"message": "Email not verified"}
   * @responseBody 400 - {"message": "Invalid old password"}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   * @responseBody 422 - {"errors": [{"message": "The newPassword field must have at least 8 characters", "rule": "minLength", "field": "newPassword"}]}
   */
  async changePassword({ request, response, auth, i18n }: HttpContext) {
    const data = request.only(['oldPassword', 'newPassword'])
    const validatedUserData = await ChangePasswordValidator.validate(data)
    const user = auth.user
    if (!user) return response.notFound({ message: i18n.t('messages.auth.userNotFound') })
    if (!user.verified)
      return response.badRequest({ message: i18n.t('messages.auth.emailNotVerified') })
    if (!(await User.verifyCredentials(user.email, validatedUserData.oldPassword)))
      return response.badRequest({ message: i18n.t('messages.auth.invalidOldPassword') })
    user.password = validatedUserData.newPassword
    await user.save()
    await this.revokeOtherSessions(user, user.currentAccessToken?.identifier)

    return response.ok(user)
  }

  /**
   * @setPassword
   * @operationId setPassword
   * @tag AUTH
   * @summary Set a first password on an account that has none
   * @description Gives a password to an account created via OAuth, so it can also sign in with email and password. No old password is asked. Requires a session token (named API tokens are refused), a verified email and an account without a password. Other sessions are revoked.
   * @requestBody <SetPasswordValidator>
   * @responseBody 200 - {"user": {"id": 1, "username": "player", "email": "player@example.com", "verified": true, "hasPassword": true, "provider": "google", "role": "user", "avatarUrl": "", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}}
   * @responseBody 400 - {"message": "Email not verified"}
   * @responseBody 400 - {"message": "This account already has a password"}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   * @responseBody 403 - {"message": "API tokens cannot set a password"}
   * @responseBody 422 - {"errors": [{"message": "The password field must have at least 8 characters", "rule": "minLength", "field": "password"}]}
   */
  async setPassword({ request, response, auth, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    if (user.currentAccessToken.name !== null)
      return response.forbidden({ message: i18n.t('messages.auth.sessionRequired') })
    const { password } = await SetPasswordValidator.validate(request.only(['password']))
    if (!user.verified)
      return response.badRequest({ message: i18n.t('messages.auth.emailNotVerified') })
    if (user.hasPassword)
      return response.badRequest({ message: i18n.t('messages.auth.passwordAlreadySet') })

    user.password = password
    user.hasPassword = true
    await user.save()
    await this.revokeOtherSessions(user, user.currentAccessToken.identifier)

    return response.ok({ user: user.serializeForOwner() })
  }

  /** Named API tokens (automation) are kept. */
  private async revokeOtherSessions(user: User, currentTokenId: unknown) {
    const tokens = await User.accessTokens.all(user)
    await Promise.all(
      tokens
        .filter((token) => token.identifier !== currentTokenId && token.name === null)
        .map((token) => User.accessTokens.delete(user, token.identifier))
    )
  }

  /**
   * @changeUsername
   * @operationId changeUsername
   * @tag AUTH
   * @summary Change the authenticated user's username
   * @description Updates the display username of the currently authenticated user. Usernames are not unique. Requires authentication. Returns the updated user (including their own email).
   * @requestBody <ChangeUsernameValidator>
   * @responseBody 200 - {"user": {"id": 1, "username": "new_name", "email": "player@example.com", "verified": true, "provider": "", "role": "user", "avatarUrl": "", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}}
   * @responseBody 400 - {"message": "This username is already taken"}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   * @responseBody 422 - {"errors": [{"message": "The username field must have at least 3 characters", "rule": "minLength", "field": "username"}]}
   */
  async changeUsername({ request, response, auth, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    const { username } = await ChangeUsernameValidator.validate(request.only(['username']))
    if (await User.isUsernameTaken(username, user.id))
      return response.badRequest({ message: i18n.t('messages.auth.usernameTaken') })
    user.username = username
    await user.save()
    return response.ok({ user: user.serializeForOwner() })
  }

  /**
   * @updateLocale
   * @operationId updateLocale
   * @tag AUTH
   * @summary Change the authenticated user's preferred language
   * @description Sets the language used for the emails sent to the authenticated user (verification, password reset, moderation verdicts, ownership claims). It is first set at sign-up from the site language. `es` is accepted as a site language; emails without a Spanish translation are sent in English. Requires authentication. Returns the updated user (including their own email).
   * @requestBody <UpdateLocaleValidator>
   * @responseBody 200 - {"user": {"id": 1, "username": "player", "email": "player@example.com", "verified": true, "provider": "", "role": "user", "avatarUrl": "", "locale": "fr", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   * @responseBody 422 - {"errors": [{"message": "The selected locale is invalid", "rule": "enum", "field": "locale"}]}
   */
  async updateLocale({ request, response, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const { locale } = await UpdateLocaleValidator.validate(request.only(['locale']))
    user.locale = locale
    await user.save()
    return response.ok({ user: user.serializeForOwner() })
  }

  /**
   * @updateAvatar
   * @operationId updateAvatar
   * @tag AUTH
   * @summary Upload the authenticated user's avatar
   * @description Accepts a multipart upload under the form field `avatar` (max 5 MB, extensions `jpg`, `jpeg`, `png`, `webp`, `gif`). The image is converted to a 256x256 WebP, stored via Drive, and its relative URL is saved on the user. Returns the updated user. Requires authentication.
   * @requestFormDataBody {"avatar": {"type": "string", "format": "binary"}}
   * @responseBody 200 - {"user": {"id": 1, "username": "player", "email": "player@example.com", "verified": true, "provider": "", "role": "user", "avatarUrl": "/images/avatars/1-3f1c2c5e-8b7d-4f1a-9b6e-1d8a0c2e3f44.webp", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}}
   * @responseBody 400 - {"error": "No image provided"}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   */
  async updateAvatar({ request, response, auth, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    const image = request.file('avatar', {
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    })

    const upload = await readUploadedImage(image)
    if (!upload.ok) {
      if (upload.reason === 'missing') {
        return response.badRequest({ error: i18n.t('messages.auth.noImageProvided') })
      }
      if (upload.reason === 'invalid') {
        return response.badRequest({ error: upload.errors })
      }
      return response.badRequest({ error: i18n.t('messages.auth.invalidUpload') })
    }

    const previousAvatar = user.avatarUrl
    user.avatarUrl = await ImageStorageService.storeUserAvatar(user.id, upload.buffer)
    await user.save()

    // Remove the previous avatar (only our own uploads — never an OAuth URL).
    if (previousAvatar?.startsWith('/images/avatars/')) {
      await ImageStorageService.deletePublicAsset(previousAvatar)
    }

    return response.ok({ user: user.serializeForOwner() })
  }

  /**
   * @logout
   * @operationId logout
   * @tag AUTH
   * @summary Log out of the current session
   * @description Revokes the access token presented on this request, invalidating only the current session server-side. Requires authentication.
   * @responseBody 200 - {"message": "Logged out"}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   */
  async logout({ auth, response, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    await User.accessTokens.delete(user, user.currentAccessToken.identifier)
    return response.ok({ message: i18n.t('messages.auth.loggedOut') })
  }

  /**
   * @logoutAll
   * @operationId logoutAll
   * @tag AUTH
   * @summary Revoke all sessions (log out of every device)
   * @description Revokes every access token of the authenticated user, including the current one, signing them out on all devices. Useful after a suspected compromise. Requires authentication.
   * @responseBody 200 - {"message": "All sessions revoked", "revoked": 3}
   * @responseBody 401 - {"errors": [{"message": "Unauthorized access"}]}
   */
  async logoutAll({ auth, response, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    const tokens = await User.accessTokens.all(user)
    // Only revoke session tokens; named API tokens are managed separately.
    const sessions = tokens.filter((token) => token.name === null)
    await Promise.all(sessions.map((token) => User.accessTokens.delete(user, token.identifier)))
    return response.ok({
      message: i18n.t('messages.auth.allSessionsRevoked'),
      revoked: sessions.length,
    })
  }

  /**
   * @providerLogin
   * @operationId oauthProviderLogin
   * @tag AUTH
   * @summary Start an OAuth login flow with a third-party provider
   * @description Issues an HTTP redirect to the chosen OAuth provider's authorization URL. The provider will redirect back to the corresponding callback endpoint (googleCallback or discordCallback) once the user has approved or denied access.
   * @paramPath provider - The OAuth provider to use - @type(string) @enum(google,discord) @required
   * @responseBody 302 - Redirect to the provider's authorization URL
   * @responseBody 400 - {"errors": [{"message": "Unknown OAuth provider"}]}
   */
  async providerLogin({ ally, request, response, i18n }: HttpContext) {
    const provider = request.param('provider')
    if (provider !== 'discord' && provider !== 'google') {
      return response.badRequest({ error: i18n.t('messages.auth.unsupportedProvider') })
    }
    const driverInstance = ally.use(provider)
    return await driverInstance.redirect()
  }

  /**
   * @discordCallback
   * @operationId oauthDiscordCallback
   * @tag AUTH
   * @summary OAuth callback endpoint for Discord
   * @description Handles the redirect from Discord after the user grants or denies access. When the request carries a valid bearer token, the Discord account is linked to that user instead of signing in (409 if it already belongs to another account). Otherwise finds the user by linked Discord account, then by email, or creates it (using Discord nickname, avatar and verified-email state), then returns the user along with a freshly issued access token. If an account with the same email already exists but Discord is not linked to it yet, no login happens: a confirmation email is sent to the account owner and a 202 is returned (the link becomes usable once confirmProviderLink is called). Errors during the OAuth handshake (cancellation, state mismatch, generic provider error) are returned as 400 responses.
   * @responseBody 200 - {"user": {"id": 1, "username": "discord_user", "verified": true, "provider": "discord", "role": "user", "avatarUrl": "https://cdn.discordapp.com/avatars/...", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}, "accessToken": {"type": "bearer", "token": "oat_...", "expiresAt": "2026-06-27T12:00:00.000Z"}}
   * @responseBody 200 - {"status": "linked"}
   * @responseBody 409 - {"message": "This account is already linked to another Minecraft Stats account"}
   * @responseBody 202 - {"status": "link_email_sent", "message": "We sent you an email to confirm adding this sign-in method to your account."}
   * @responseBody 400 - {"message": "You have cancelled the login process"}
   * @responseBody 400 - {"message": "We are unable to verify the request. Please try again"}
   * @responseBody 400 - {"message": "An error occurred while logging in. Please try again"}
   */
  async discordCallback(ctx: HttpContext) {
    return this.handleProviderCallback(ctx, 'discord')
  }

  /**
   * If the user's avatar is still an external provider URL, download it once and
   * store it on our own storage so we don't depend on (or hotlink) the provider's
   * CDN. Best-effort: on failure we keep the external URL.
   */
  private async rehostProviderAvatar(user: User): Promise<void> {
    if (!user.avatarUrl || !/^https?:\/\//i.test(user.avatarUrl)) return

    const stored = await ImageStorageService.storeUserAvatarFromUrl(user.id, user.avatarUrl)
    if (stored) {
      user.avatarUrl = stored
      await user.save()
    }
  }

  /**
   * @googleCallback
   * @operationId oauthGoogleCallback
   * @tag AUTH
   * @summary OAuth callback endpoint for Google
   * @description Handles the redirect from Google after the user grants or denies access. When the request carries a valid bearer token, the Google account is linked to that user instead of signing in (409 if it already belongs to another account). Otherwise finds the user by linked Google account, then by email, or creates it (Google accounts are treated as verified) and returns the user with a freshly issued access token. If an account with the same email already exists but Google is not linked to it yet, no login happens: a confirmation email is sent to the account owner and a 202 is returned (the link becomes usable once confirmProviderLink is called). Errors during the OAuth handshake (cancellation, state mismatch, generic provider error) are returned as 400 responses.
   * @responseBody 200 - {"user": {"id": 1, "username": "Google User", "verified": true, "provider": "google", "role": "user", "avatarUrl": "https://lh3.googleusercontent.com/...", "createdAt": "2026-05-28T12:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}, "accessToken": {"type": "bearer", "token": "oat_...", "expiresAt": "2026-06-27T12:00:00.000Z"}}
   * @responseBody 200 - {"status": "linked"}
   * @responseBody 409 - {"message": "This account is already linked to another Minecraft Stats account"}
   * @responseBody 202 - {"status": "link_email_sent", "message": "We sent you an email to confirm adding this sign-in method to your account."}
   * @responseBody 400 - {"message": "You have cancelled the login process"}
   * @responseBody 400 - {"message": "We are unable to verify the request. Please try again"}
   * @responseBody 400 - {"message": "An error occurred while logging in. Please try again"}
   */
  async googleCallback(ctx: HttpContext) {
    return this.handleProviderCallback(ctx, 'google')
  }

  /**
   * Handshake OAuth commun aux deux providers. Issues possibles :
   * - requête authentifiée → l'identité OAuth est liée au compte connecté
   *   (session + OAuth prouvent les deux côtés, aucun email de confirmation) ;
   * - compte inexistant → création (provider confirmé d'office) + connexion ;
   * - identité ou provider déjà lié (ligne user_providers confirmée) → connexion ;
   * - compte existant sans ce provider → AUCUNE connexion : un email identique ne
   *   prouve pas la possession du compte (pre-account takeover). On envoie un
   *   email de confirmation et le lien ne devient utilisable qu'une fois validé
   *   via confirmProviderLink.
   */
  private async handleProviderCallback(
    { ally, auth, response, i18n, request }: HttpContext,
    provider: 'google' | 'discord'
  ) {
    const driverInstance = ally.use(provider)

    // Ces trois contrôles doivent précéder `user()` : l'échange du code lève déjà
    // E_OAUTH_STATE_MISMATCH / E_OAUTH_MISSING_CODE en interne, donc les tester
    // après ne renvoyait jamais nos messages traduits.
    if (driverInstance.accessDenied())
      return response.badRequest({ message: i18n.t('messages.auth.oauthCancelled') })

    if (driverInstance.stateMisMatch())
      return response.badRequest({
        message: i18n.t('messages.auth.oauthStateMismatch'),
      })

    if (driverInstance.hasError())
      return response.badRequest({
        message: i18n.t('messages.auth.oauthError'),
      })

    const oauthUser = await driverInstance.user()
    const providerUserId = String(oauthUser.id)
    // Google affirme l'email vérifié ; Discord expose l'état explicitement.
    const isEmailVerified = provider === 'google' || oauthUser.emailVerificationState === 'verified'

    if (await auth.check()) {
      const currentUser = auth.getUserOrFail()
      if (currentUser.blacklistedAt) {
        return response.forbidden({ message: i18n.t('messages.auth.accountBlacklisted') })
      }

      const outcome = await ProviderAccountService.link(currentUser, provider, providerUserId)
      if (outcome !== 'linked') {
        return response.conflict({
          message: i18n.t(`messages.auth.${outcome}`, { provider: PROVIDER_NAMES[provider] }),
        })
      }
      return { status: 'linked' }
    }

    // Find-or-create manuel (plutôt que firstOrCreate) : le pseudo fourni peut
    // entrer en collision avec un username existant, donc on en dérive un unique
    // à la création pour ne pas violer l'index unique lower(username).
    let user =
      (await ProviderAccountService.findOwner(provider, providerUserId, oauthUser.email)) ??
      (await User.findBy('email', oauthUser.email))

    if (user?.blacklistedAt) {
      return response.forbidden({ message: i18n.t('messages.auth.accountBlacklisted') })
    }

    if (!user) {
      const ipHash = BlacklistService.ipHash(request)
      if (await BlacklistService.isEmailOrIpBlacklisted({ email: oauthUser.email, ipHash })) {
        return response.forbidden({ message: i18n.t('messages.auth.accountBlacklisted') })
      }

      user = await User.create({
        email: oauthUser.email,
        username: await User.generateUniqueUsername(
          provider === 'discord' ? oauthUser.nickName : oauthUser.name
        ),
        password: Math.random().toString(36).slice(2),
        hasPassword: false,
        verified: isEmailVerified,
        provider,
        avatarUrl: oauthUser.avatarUrl,
        locale: request.language([...SUPPORTED_LOCALES]) as SupportedLocale | null,
      })
      await UserProvider.create({
        userId: user.id,
        provider,
        providerUserId,
        confirmedAt: DateTime.now(),
      })
    }

    const link = await UserProvider.query()
      .where('user_id', user.id)
      .where('provider', provider)
      .first()

    if (!link?.confirmedAt) {
      // Même pattern que le reset de mot de passe : token brut fort dans le mail,
      // seul son hash SHA-256 est persisté, valide 1h.
      const rawToken = randomBytes(32).toString('base64url')
      await UserProvider.updateOrCreate(
        { userId: user.id, provider },
        {
          providerUserId,
          linkTokenHash: createHash('sha256').update(rawToken).digest('hex'),
          linkTokenExpiresAt: DateTime.now().plus({ hours: 1 }),
        }
      )
      await mail.sendLater(
        new ProviderLinkNotification(user, provider, rawToken, user.locale ?? i18n.locale)
      )
      return response.accepted({
        status: 'link_email_sent',
        message: i18n.t('messages.auth.providerLinkEmailSent'),
      })
    }

    // Un compte peut porter une identité d'une autre adresse : sans email vérifié,
    // un compte Discord créé avec l'email de la victime ne doit pas ouvrir sa session.
    if (link.providerUserId && link.providerUserId !== providerUserId && !isEmailVerified) {
      return response.conflict({
        message: i18n.t('messages.auth.anotherIdentityLinked', {
          provider: PROVIDER_NAMES[provider],
        }),
      })
    }
    if (!link.providerUserId) {
      link.providerUserId = providerUserId
      await link.save()
    }

    await this.rehostProviderAvatar(user)

    return {
      user,
      accessToken: await User.accessTokens.create(user),
    }
  }
}
