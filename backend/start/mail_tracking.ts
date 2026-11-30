/*
|--------------------------------------------------------------------------
| Journal des e-mails envoyés
|--------------------------------------------------------------------------
|
| Chaque envoi (ou échec) via Resend laisse une ligne dans `sent_emails`, que
| start/metrics.ts agrège pour suivre les quotas du plan.
|
*/

import emitter from '@adonisjs/core/services/emitter'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import type { MessageBodyTemplates } from '@adonisjs/mail/types'

function templateName(views: MessageBodyTemplates) {
  return views.html?.template.replace(/^emails\//, '').replace(/_html$/, '') ?? 'unknown'
}

// Resend répond `{ name: 'daily_quota_exceeded', ... }` : on garde ce nom quand il est lisible.
async function errorCode(error: unknown) {
  const response = error instanceof Error ? (error.cause as { response?: unknown })?.response : null
  if (!(response instanceof Response)) return 'unknown'
  const body = (await response.json().catch(() => null)) as { name?: unknown } | null
  return typeof body?.name === 'string' ? body.name : `http_${response.status}`
}

function record(row: { template: string | null; status: 'sent' | 'failed'; errorCode?: string }) {
  return db
    .table('sent_emails')
    .insert({ template: row.template, status: row.status, error_code: row.errorCode ?? null })
    .catch((error) => logger.warn({ err: error }, 'MAIL: impossible de journaliser un envoi'))
}

emitter.on('mail:sent', ({ views }) => record({ template: templateName(views), status: 'sent' }))

emitter.on('queued:mail:error', async ({ error }) => {
  const code = await errorCode(error)
  logger.warn({ err: error, code }, 'MAIL: échec d’envoi')
  await record({ template: null, status: 'failed', errorCode: code })
})
