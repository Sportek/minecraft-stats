import type { PanelService } from '../services/panel_service.js'

const INTERVAL_MS = 10 * 60_000

export function schedulePanelRefresh(panels: PanelService) {
  const run = async () => {
    await panels.refresh().catch((error) => console.warn('Panels not refreshed:', error))
    setTimeout(run, INTERVAL_MS)
  }
  setTimeout(run, INTERVAL_MS)
}
