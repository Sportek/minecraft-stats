export const VISITOR_REPORT_REASONS = [
  'phishing',
  'impersonation',
  'inappropriate_content',
  'other',
] as const

// `unsafe_link` is only filed by the nightly Web Risk check.
export type LinkReportReason = (typeof VISITOR_REPORT_REASONS)[number] | 'unsafe_link'

export type LinkReportStatus = 'open' | 'resolved'
