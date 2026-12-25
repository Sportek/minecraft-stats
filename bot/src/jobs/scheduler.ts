import type { AlertService } from '../services/alert_service.js'
import type { PanelService } from '../services/panel_service.js'
import type { WeeklyService } from '../services/weekly_service.js'

const INTERVAL_MS = 10 * 60_000

function every(label: string, task: () => Promise<void>) {
  const run = async () => {
    await task().catch((error) => console.warn(`${label} failed:`, error))
    setTimeout(run, INTERVAL_MS)
  }
  setTimeout(run, INTERVAL_MS)
}

export function scheduleJobs(panels: PanelService, alerts: AlertService, weekly: WeeklyService) {
  every('Panel refresh', () => panels.refresh())
  every('Alert check', () => alerts.check())
  every('Weekly ranking', () => weekly.publishDue())
}
