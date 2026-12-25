import Server from '#models/server'
import User from '#models/user'
import UserPolicy from '#policies/user_policy'
import BlacklistService from '#services/blacklist_service'
import DuplicateAccountService from '#services/duplicate_account_service'
import UserActivityService from '#services/user_activity_service'
import {
  CreateUserValidator,
  UpdateUserBlacklistValidator,
  UpdateUserValidator,
} from '#validators/user'
import { requireAbility } from '#utils/require_ability'
import type { HttpContext } from '@adonisjs/core/http'

export default class UsersController {
  /**
   * @listUsers
   * @operationId listUsers
   * @tag USERS
   * @summary List all users (admin only)
   * @description Returns the full collection of users registered on the platform. Requires an authenticated admin (gated by `UserPolicy.manage`).
   * @responseBody 200 - <User[]>
   * @responseBody 401 - {"message": "Unauthorized"}
   * @responseBody 403 - {"message": "Unauthorized"}
   */
  async index({ response, bouncer, i18n }: HttpContext) {
    if (await bouncer.with(UserPolicy).denies('manage')) {
      return response.forbidden({ message: i18n.t('messages.users.unauthorized') })
    }
    const users = await User.all()
    return response.ok(users)
  }

  /**
   * @createUser
   * @operationId createUser
   * @tag USERS
   * @summary Create a new user
   * @description Creates a new user account. The request is gated by `UserPolicy.store` so the caller must be authenticated and authorized. The body is validated against `CreateUserValidator` (username 3-254 chars, email, password 8-72 chars).
   * @requestBody <CreateUserValidator>
   * @responseBody 200 - <User>
   * @responseBody 403 - {"message": "Unauthorized"}
   * @responseBody 422 - {"errors": [{"message": "Validation failed", "field": "email"}]}
   */
  async store({ request, response, bouncer, i18n }: HttpContext) {
    if (await bouncer.with(UserPolicy).denies('store')) {
      return response.forbidden({ message: i18n.t('messages.users.unauthorized') })
    }
    const data = request.only(['username', 'email', 'password'])
    const validatedUserData = await CreateUserValidator.validate(data)
    const user = await User.create(validatedUserData)
    return response.ok(user)
  }

  /**
   * @showUser
   * @operationId showUser
   * @tag USERS
   * @summary Get a single user (admin only)
   * @description Returns the user identified by `id`. Requires an authenticated admin (gated by `UserPolicy.manage`). Responds with `null` (HTTP 200) when no user matches the id, since the controller uses `User.find` rather than `findOrFail`.
   * @paramPath id - User ID - @type(number) @example(7) @required
   * @responseBody 200 - <User>
   * @responseBody 401 - {"message": "Unauthorized"}
   * @responseBody 403 - {"message": "Unauthorized"}
   */
  async show({ params, response, bouncer, i18n }: HttpContext) {
    if (await bouncer.with(UserPolicy).denies('manage')) {
      return response.forbidden({ message: i18n.t('messages.users.unauthorized') })
    }
    const user = await User.find(params.id)
    return response.ok(user)
  }

  /**
   * @updateUser
   * @operationId updateUser
   * @tag USERS
   * @summary Update a user
   * @description Updates `username`, `email` and/or `password` of an existing user. The body is validated against `UpdateUserValidator` (all fields optional). Authorization is enforced by `UserPolicy.update`.
   * @paramPath id - User ID - @type(number) @example(7) @required
   * @requestBody <UpdateUserValidator>
   * @responseBody 200 - <User>
   * @responseBody 403 - "Unauthorized"
   * @responseBody 404 - {"message": "User not found"}
   * @responseBody 422 - {"errors": [{"message": "Validation failed", "field": "email"}]}
   */
  async update({ params, request, response, bouncer, i18n }: HttpContext) {
    if (await bouncer.with(UserPolicy).denies('update')) {
      return response.forbidden(i18n.t('messages.users.unauthorized'))
    }
    const data = request.only(['username', 'email', 'password'])
    const validatedUserData = await UpdateUserValidator.validate(data)
    const user = await User.find(params.id)
    if (!user) return response.notFound({ message: i18n.t('messages.users.notFound') })
    await user.merge(validatedUserData)
    if (validatedUserData.password) user.hasPassword = true
    await user.save()
    return response.ok(user)
  }

  /**
   * @destroyUser
   * @operationId destroyUser
   * @tag USERS
   * @summary Delete a user
   * @description Permanently removes the user identified by `id`. Authorization is enforced by `UserPolicy.destroy`.
   * @paramPath id - User ID - @type(number) @example(7) @required
   * @responseBody 200 - <User>
   * @responseBody 403 - {"message": "Unauthorized"}
   * @responseBody 404 - {"message": "User not found"}
   */
  async destroy({ params, response, bouncer, i18n }: HttpContext) {
    if (await bouncer.with(UserPolicy).denies('destroy')) {
      return response.forbidden({ message: i18n.t('messages.users.unauthorized') })
    }
    const user = await User.find(params.id)
    if (!user) return response.notFound({ message: i18n.t('messages.users.notFound') })
    await user.delete()
    return response.ok(user)
  }

  /**
   * @adminListUsers
   * @operationId adminListUsers
   * @tag USERS_ADMIN
   * @summary List users for admin management (paginated)
   * @description Returns a paginated list of users for the admin panel. Supports search across `username`/`email` and filtering by role. Requires an authenticated admin (gated by `UserPolicy.manage`).
   * @paramQuery page - Page number (defaults to 1) - @type(number) @example(1)
   * @paramQuery limit - Items per page (defaults to 20) - @type(number) @example(20)
   * @paramQuery search - Substring matched against username and email (case-insensitive) - @type(string) @example(gabriel)
   * @paramQuery role - Role filter: `admin`, `writer`, `user`, or `all` (default) - @type(string) @example(admin)
   * @responseBody 200 - {"meta": {"total": 100, "perPage": 20, "currentPage": 1, "lastPage": 5, "firstPage": 1, "firstPageUrl": "/?page=1", "lastPageUrl": "/?page=5", "nextPageUrl": "/?page=2", "previousPageUrl": ""}, "data": [{"id": 1, "username": "admin", "role": "admin", "verified": true, "provider": "", "avatarUrl": "", "createdAt": "2025-01-01T00:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}]}
   * @responseBody 401 - {"error": "Unauthorized"}
   * @responseBody 403 - {"error": "Access denied. Admin privileges required."}
   */
  async adminIndex(ctx: HttpContext) {
    const { request, response } = ctx
    const authorized = await requireAbility(
      ctx,
      () => ctx.bouncer.with(UserPolicy).denies('manage'),
      {
        unauthorized: 'messages.users.unauthorized',
        forbidden: 'messages.users.adminRequired',
      }
    )
    if (!authorized) return

    const page = Math.max(1, Number.parseInt(request.input('page', 1), 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(request.input('limit', 20), 10) || 20))
    const search = request.input('search', '')
    const role = request.input('role', 'all')

    const query = User.query().orderBy('created_at', 'desc')

    if (search) {
      query.where((q) => {
        q.whereILike('username', `%${search}%`).orWhereILike('email', `%${search}%`)
      })
    }

    if (role !== 'all') {
      query.where('role', role)
    }

    const users = await query.paginate(page, limit)

    return response.ok(users)
  }

  /**
   * @adminShowUser
   * @operationId adminShowUser
   * @tag USERS_ADMIN
   * @summary Get a user's profile and uploaded servers (admin only)
   * @description Returns a single user's full profile — including the normally hidden `email`, the registration `provider` (`null` for email/password sign-ups), and `verified` status — alongside every server they have uploaded, any candidate duplicate accounts (other users sharing the same device or hashed IP, from the analytics visitor tables) and their usage over the last 30 days (`activity`: connections — visits cut on 30 minutes of inactivity, not logins —, page views, devices, active days, time spent, per-day series and top pages). Requires an authenticated admin (gated by `UserPolicy.manage`).
   * @paramPath id - User ID - @type(number) @example(7) @required
   * @responseBody 200 - {"user": {"id": 7, "username": "gabriel", "email": "gabriel@example.com", "role": "user", "verified": true, "provider": "discord", "avatarUrl": "", "createdAt": "2025-01-01T00:00:00.000Z", "updatedAt": "2026-05-28T12:00:00.000Z"}, "servers": [{"id": 1, "name": "Hypixel", "address": "mc.hypixel.net", "port": 25565, "type": "java", "imageUrl": "", "lastPlayerCount": 1200, "peakPlayerCount": 5000, "lastOnlineAt": "2026-05-28T12:00:00.000Z", "createdAt": "2025-01-01T00:00:00.000Z"}], "duplicates": [{"id": 9, "username": "gab2", "email": "gab2@example.com", "role": "user", "createdAt": "2025-02-01T00:00:00.000Z", "signals": {"sameDevice": true, "sameIp": true}}], "activity": {"connections": 42, "pageViews": 310, "devices": 2, "activeDays": 18, "timeSpentMs": 4200000, "viewsPerConnection": 7.4, "firstSeenAt": "2026-05-01T10:00:00.000Z", "lastSeenAt": "2026-05-28T09:12:00.000Z", "series": [{"day": "2026-05-28T00:00:00.000Z", "connections": 3, "pageViews": 21}], "topPages": [{"path": "/servers/:id", "views": 120}]}, "stats": {"serverCount": 1, "duplicateCount": 1}}
   * @responseBody 401 - {"error": "Unauthorized"}
   * @responseBody 403 - {"error": "Access denied. Admin privileges required."}
   * @responseBody 404 - {"error": "User not found"}
   */
  async adminShow(ctx: HttpContext) {
    const { params, response, i18n } = ctx
    const authorized = await requireAbility(
      ctx,
      () => ctx.bouncer.with(UserPolicy).denies('manage'),
      {
        unauthorized: 'messages.users.unauthorized',
        forbidden: 'messages.users.adminRequired',
      }
    )
    if (!authorized) return

    const user = await User.find(params.id)
    if (!user) {
      return response.notFound({ error: i18n.t('messages.users.notFound') })
    }

    const servers = await Server.query()
      .apply((scopes) => scopes.withHidden())
      .where('user_id', user.id)
      .preload('languages')
      .orderBy('created_at', 'desc')

    const duplicates = await DuplicateAccountService.forUser(user.id)

    // Fenêtre par défaut du service (30 derniers jours) : le détail admin montre
    // l'activité récente, pas l'historique complet du compte.
    const activity = await UserActivityService.forUser(user.id, { fromDate: null, toDate: null })

    // `email` and `provider` are intentionally surfaced here even though the model
    // hides `email` from default serialization — this admin-only view needs them.
    return response.ok({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        verified: user.verified,
        provider: user.provider,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      servers,
      duplicates,
      activity,
      stats: {
        serverCount: servers.length,
        duplicateCount: duplicates.length,
      },
    })
  }

  /**
   * @adminUpdateUserRole
   * @operationId adminUpdateUserRole
   * @tag USERS_ADMIN
   * @summary Update a user's role (admin only)
   * @description Sets the target user's role. The body must contain a `role` field whose value is one of `admin`, `writer`, `support`, or `user`; any other value is rejected with 400. Authorization is enforced by `UserPolicy.updateRole` against the target user.
   * @paramPath id - User ID of the user being updated - @type(number) @example(7) @required
   * @requestBody {"role": "admin"}
   * @responseBody 200 - <User>
   * @responseBody 400 - {"error": "Invalid role. Must be admin, writer, support, or user."}
   * @responseBody 401 - {"error": "Unauthorized"}
   * @responseBody 403 - {"error": "Access denied. Cannot change this user's role."}
   * @responseBody 404 - {"error": "User not found"}
   */
  async updateRole({ params, request, response, auth, bouncer, i18n }: HttpContext) {
    const currentUser = auth.user
    if (!currentUser) {
      return response.unauthorized({ error: i18n.t('messages.users.unauthorized') })
    }

    const targetUser = await User.find(params.id)
    if (!targetUser) {
      return response.notFound({ error: i18n.t('messages.users.notFound') })
    }

    if (await bouncer.with(UserPolicy).denies('updateRole', targetUser)) {
      return response.forbidden({ error: i18n.t('messages.users.cannotChangeRole') })
    }

    const newRole = request.input('role')
    if (!['admin', 'writer', 'support', 'user'].includes(newRole)) {
      return response.badRequest({ error: i18n.t('messages.users.invalidRole') })
    }

    targetUser.role = newRole
    await targetUser.save()

    return response.ok(targetUser)
  }

  /**
   * @adminUpdateUserBlacklist
   * @operationId adminUpdateUserBlacklist
   * @tag USERS_ADMIN
   * @summary Blacklist or unblacklist a user (admin only)
   * @description Bans or unbans the target user. Banning revokes all their active sessions immediately and records their email (and any IP hashes linked to their account) in the blacklist so re-registration is also blocked. Authorization is enforced by `UserPolicy.blacklist` against the target user.
   * @paramPath id - User ID of the user being updated - @type(number) @example(7) @required
   * @requestBody <UpdateUserBlacklistValidator>
   * @responseBody 200 - <User>
   * @responseBody 401 - {"error": "Unauthorized"}
   * @responseBody 403 - {"error": "Access denied. Cannot blacklist this user."}
   * @responseBody 404 - {"error": "User not found"}
   */
  async updateBlacklist({ params, request, response, auth, bouncer, i18n }: HttpContext) {
    const currentUser = auth.user
    if (!currentUser) {
      return response.unauthorized({ error: i18n.t('messages.users.unauthorized') })
    }

    const targetUser = await User.find(params.id)
    if (!targetUser) {
      return response.notFound({ error: i18n.t('messages.users.notFound') })
    }

    if (await bouncer.with(UserPolicy).denies('blacklist', targetUser)) {
      return response.forbidden({ error: i18n.t('messages.users.cannotBlacklistSelf') })
    }

    const data = await UpdateUserBlacklistValidator.validate(
      request.only(['blacklisted', 'reason'])
    )

    if (data.blacklisted) {
      await BlacklistService.blacklistUser(targetUser, currentUser, data.reason ?? null)
    } else {
      await BlacklistService.unblacklistUser(targetUser)
    }

    return response.ok(targetUser)
  }
}
