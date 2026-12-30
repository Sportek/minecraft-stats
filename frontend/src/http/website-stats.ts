import { getBaseUrl } from "@/app/_cheatcode";

export interface WebsiteStats {
  totalRecords: number;
  totalServers: number;
  playersOnline: number;
}

/** `null` when the API cannot be reached, so the page still renders (and builds) without the figures. */
export const getWebsiteStats = async (): Promise<WebsiteStats | null> => {
  const response = await fetch(`${getBaseUrl()}/website-stats`, { next: { revalidate: 3600 } }).catch(() => null);
  return response?.ok ? response.json() : null;
};
