import vine from '@vinejs/vine'
import { VISITOR_REPORT_REASONS } from '../constants/link_report.js'

export const CreateLinkReportValidator = vine.compile(
  vine.object({
    reason: vine.enum(VISITOR_REPORT_REASONS),
    details: vine.string().trim().maxLength(1000).optional(),
    turnstileToken: vine.string().maxLength(2048).optional(),
  })
)
