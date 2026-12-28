export type Device = 'mobile' | 'tablet' | 'desktop'

export function normalizeSource(raw: string | undefined): string {
  const source = (raw ?? '')
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 40)
  return source || 'direct'
}

export function deviceOf(userAgent: string): Device {
  if (/ipad|tablet|android(?!.*mobi)/i.test(userAgent)) return 'tablet'
  if (/mobi|iphone|android/i.test(userAgent)) return 'mobile'
  return 'desktop'
}

export function isRobot(userAgent: string): boolean {
  return (
    !userAgent || /bot\b|crawl|spider|slurp|headless|preview|facebookexternalhit/i.test(userAgent)
  )
}
