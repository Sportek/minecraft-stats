import { loadEmailSnapshot } from '#start/metrics'
import emitter from '@adonisjs/core/services/emitter'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import type { MailEvents } from '@adonisjs/mail/types'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

function sentEvent(template: string) {
  return { mailerName: 'resend', views: { html: { template } } } as MailEvents['mail:sent']
}

function resendError(status: number, body: unknown) {
  return new Error('Unable to send email using the resend transport', {
    cause: { response: new Response(JSON.stringify(body), { status }) },
  })
}

async function lastRow() {
  return db.from('sent_emails').orderBy('id', 'desc').firstOrFail()
}

test.group('Journal des e-mails', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('enregistre un envoi réussi avec le nom de son template', async ({ assert }) => {
    await emitter.emit('mail:sent', sentEvent('emails/verify_email_html'))

    const row = await lastRow()
    assert.equal(row.template, 'verify_email')
    assert.equal(row.status, 'sent')
    assert.isNull(row.error_code)
  })

  test('enregistre un échec avec le code renvoyé par Resend', async ({ assert }) => {
    await emitter.emit('queued:mail:error', {
      mailerName: 'resend',
      error: resendError(429, { statusCode: 429, name: 'daily_quota_exceeded' }),
    })

    const row = await lastRow()
    assert.isNull(row.template)
    assert.equal(row.status, 'failed')
    assert.equal(row.error_code, 'daily_quota_exceeded')
  })

  test("se rabat sur le statut HTTP quand le corps n'est pas lisible", async ({ assert }) => {
    await emitter.emit('queued:mail:error', {
      mailerName: 'resend',
      error: resendError(500, 'oops'),
    })

    const row = await lastRow()
    assert.equal(row.error_code, 'http_500')
  })

  test('compte le jour et le mois en UTC, comme Resend', async ({ assert }) => {
    const before = await loadEmailSnapshot()
    const startOfDay = DateTime.utc().startOf('day')
    const startOfMonth = DateTime.utc().startOf('month')

    await db.table('sent_emails').multiInsert([
      { template: 'verify_email', status: 'sent', created_at: DateTime.utc().toISO() },
      {
        template: 'verify_email',
        status: 'sent',
        created_at: startOfDay.minus({ minutes: 1 }).toISO(),
      },
      {
        template: 'reset_password',
        status: 'sent',
        created_at: startOfMonth.minus({ minutes: 1 }).toISO(),
      },
      {
        template: null,
        status: 'failed',
        error_code: 'http_500',
        created_at: DateTime.utc().toISO(),
      },
    ])

    const after = await loadEmailSnapshot()
    const yesterdayIsThisMonth = startOfDay > startOfMonth
    assert.equal(after.sentToday - before.sentToday, 1)
    assert.equal(after.sentThisMonth - before.sentThisMonth, yesterdayIsThisMonth ? 2 : 1)
    assert.equal(after.sentAllTime - before.sentAllTime, 3)
    assert.equal(after.failedToday - before.failedToday, 1)

    const verifyEmails = (snapshot: typeof before) =>
      snapshot.sentThisMonthByTemplate.find((t) => t.template === 'verify_email')?.count ?? 0
    assert.equal(verifyEmails(after) - verifyEmails(before), yesterdayIsThisMonth ? 2 : 1)
  })
})
