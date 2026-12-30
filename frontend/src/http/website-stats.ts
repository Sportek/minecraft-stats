import { getBaseUrl } from "@/app/_cheatcode";

export interface WebsiteStats {
  totalRecords: number;
  totalServers: number;
  playersOnline: number;
}

/**
 * Throwing at run time makes ISR keep the last good page; during the build, where no API may be
 * reachable, `null` lets the page render without the figures.
 */
export const getWebsiteStats = async (): Promise<WebsiteStats | null> => {
  const response = await fetch(`${getBaseUrl()}/website-stats`, { next: { revalidate: 600 } }).catch(() => null);
  if (response?.ok) return response.json();
  if (process.env.NEXT_PHASE === "phase-production-build") return null;
  throw new Error(`Website stats unavailable (${response?.status ?? "network error"})`);
};
