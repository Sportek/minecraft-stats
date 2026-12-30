import Server from '#models/server'
import User from '#models/user'
import OwnershipClaimReviewedNotification from '#mails/ownership_claim_reviewed_notification'
import ProviderLinkNotification from '#mails/provider_link_notification'
import ResetPasswordNotification from '#mails/reset_password_notification'
import ServerModerationNotification from '#mails/server_moderation_notification'
import VerifyENotification from '#mails/verify_e_notification'
import { test } from '@japa/runner'
import { readFile, writeFile } from 'node:fs/promises'
import { emailTheme } from '../../app/constants/email_theme.js'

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

test.group('Card emails', (group) => {
  group.each.setup(() => {
    const websiteUrl = process.env.WEBSITE_URL
    process.env.WEBSITE_URL = 'https://minecraft-stats.com'

    return () => {
      if (websiteUrl === undefined) delete process.env.WEBSITE_URL
      else process.env.WEBSITE_URL = websiteUrl
    }
  })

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

  test('the brand colours are those of the site, orange on staging', async ({ assert }) => {
    const css = await readFile('../frontend/src/app/globals.css', 'utf8')
    const block = (selector: string) => css.split(`\n  ${selector} {`)[1].split('\n  }')[0]
    const read = (source: string, name: string) =>
      source.match(new RegExp(`--${name}: (#\\w+);`))![1]

    const themes = [
      { url: 'https://minecraft-stats.com', source: block(':root,\n  .light') },
      { url: 'https://staging.minecraft-stats.com', source: block('[data-env="staging"]') },
    ]
    for (const { url, source } of themes) {
      const { navy, buttons } = emailTheme(url)
      const { brand } = buttons
      if (url.includes('staging')) assert.equal(navy, read(source, 'navy'), url)
      assert.equal(brand.face, read(source, 'block-blue'), url)
      assert.equal(brand.highlight, read(source, 'block-blue-highlight'), url)
      assert.equal(brand.shade, read(source, 'block-blue-shade'), url)
    }
  })
})
