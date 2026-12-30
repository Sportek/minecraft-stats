import Server from '#models/server'
import User from '#models/user'
import OwnershipClaimReviewedNotification from '#mails/ownership_claim_reviewed_notification'
import ProviderLinkNotification from '#mails/provider_link_notification'
import ResetPasswordNotification from '#mails/reset_password_notification'
import ServerModerationNotification from '#mails/server_moderation_notification'
import VerifyENotification from '#mails/verify_e_notification'
import { test } from '@japa/runner'
import { writeFile } from 'node:fs/promises'

const user = new User().merge({ username: 'Sportek_', email: 'sportek@example.com' })
const server = new Server().merge({
  id: 2,
  name: 'Skyblock Legends Network — Survival, PvP & Minigames',
  address: 'play.a-very-long-server-address-that-keeps-going.example.net',
  port: 25577,
  imageUrl: '/images/servers/2',
})

const mails = (locale: string) => ({
  verify: new VerifyENotification(user, 'jwt', locale),
  reset: new ResetPasswordNotification(user, 'token', locale),
  provider: new ProviderLinkNotification(user, 'discord', 'token', locale),
  approved: new ServerModerationNotification(user, server, 'approved', locale),
  blocked: new ServerModerationNotification(user, server, 'blocked', locale),
  owned: new OwnershipClaimReviewedNotification(user, server, 'approved', 'Preuve reçue.', locale),
  declined: new OwnershipClaimReviewedNotification(user, server, 'rejected', null, locale),
})

test.group('Card emails', () => {
  test('every email renders as the card, with its button and no missing text')
    .with(['fr', 'en'])
    .run(async ({ assert }, locale) => {
      for (const [name, mail] of Object.entries(mails(locale))) {
        await mail.buildWithContents()
        const html = String(mail.message.toJSON().message.html)

        if (process.env.EMAIL_PREVIEW_DIR) {
          await writeFile(`${process.env.EMAIL_PREVIEW_DIR}/${locale}-${name}.html`, html)
        }
        assert.include(html, '/images/email/logo.png', name)
        assert.include(html, '#03205c', name)
        assert.notInclude(html, 'translation missing', name)
        assert.notInclude(html, 'undefined', name)
        assert.notInclude(html, '.svg', name)
      }
    })
})
