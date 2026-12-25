import vine from '@vinejs/vine'
import { SUPPORTED_LOCALES } from '../constants/locales.js'

export const CreateUserValidator = vine.compile(
  vine.object({
    username: vine.string().maxLength(254).minLength(3),
    email: vine.string().email().maxLength(254),
    password: vine.string().maxLength(72).minLength(8),
  })
)

export const UpdateUserValidator = vine.compile(
  vine.object({
    username: vine.string().maxLength(254).minLength(3).optional(),
    email: vine.string().email().maxLength(254).optional(),
    password: vine.string().maxLength(72).minLength(8).optional(),
  })
)

export const LoginUserValidator = vine.compile(
  vine.object({
    email: vine.string().email().maxLength(254),
    password: vine.string().maxLength(72).minLength(8),
  })
)

export const VerifyEmailValidator = vine.compile(
  vine.object({
    token: vine.string().trim(),
  })
)

export const ChangePasswordValidator = vine.compile(
  vine.object({
    oldPassword: vine.string().maxLength(72).minLength(8),
    newPassword: vine.string().maxLength(72).minLength(8),
  })
)

export const SetPasswordValidator = vine.compile(
  vine.object({
    password: vine.string().maxLength(72).minLength(8),
  })
)

export const ChangeUsernameValidator = vine.compile(
  vine.object({
    username: vine.string().trim().minLength(3).maxLength(254),
  })
)

export const UpdateLocaleValidator = vine.compile(
  vine.object({
    locale: vine.enum(SUPPORTED_LOCALES),
  })
)

export const ForgotPasswordValidator = vine.compile(
  vine.object({
    email: vine.string().email().maxLength(254),
  })
)

export const ResetPasswordValidator = vine.compile(
  vine.object({
    token: vine.string().trim(),
    password: vine.string().maxLength(72).minLength(8),
  })
)

export const LinkProviderValidator = vine.compile(
  vine.object({
    token: vine.string().trim(),
  })
)

export const UpdateUserBlacklistValidator = vine.compile(
  vine.object({
    blacklisted: vine.boolean(),
    reason: vine.string().trim().maxLength(500).optional(),
  })
)
