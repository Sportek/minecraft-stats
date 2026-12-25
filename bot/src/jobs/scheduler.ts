import type { AlertService } from '../services/alert_service.js'
import type { PanelService } from '../services/panel_service.js'
import type { ReminderService } from '../services/reminder_service.js'
import type { WeeklyService } from '../services/weekly_service.js'

const INTERVAL_MS = 10 * 60_000
const REMINDER_INTERVAL_MS = 5 * 60_000

function every(intervalMs: number, label: string, task: () => Promise<void>) {
  const run = async () => {
    await task().catch((error) => console.warn(`${label} failed:`, error))
    setTimeout(run, intervalMs)
  }
  setTimeout(run, intervalMs)
}

export function scheduleJobs(
  panels: PanelService,
  alerts: AlertService,
  reminders: ReminderService,
  weekly: WeeklyService
) {
  every(INTERVAL_MS, 'Panel refresh', () => panels.refresh())
  every(INTERVAL_MS, 'Alert check', () => alerts.check())
  every(INTERVAL_MS, 'Weekly ranking', () => weekly.publishDue())
  every(REMINDER_INTERVAL_MS, 'Vote reminders', () => reminders.check())
}
