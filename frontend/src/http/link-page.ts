import { withReadings } from "@/lib/readings";
import { getBaseUrl, HttpError } from "@/app/_cheatcode";
import type { Creator, LinkPage } from "@/types/link-page";
import type { ServerStat } from "@/types/server";
import { cache } from "react";

const DAY_MS = 24 * 60 * 60 * 1000;
const STATS_GRID_MS = 5 * 60 * 1000;

export const getLinkPage = cache(async (handle: string): Promise<LinkPage | null> => {
  const response = await fetch(`${getBaseUrl()}/link-pages/${encodeURIComponent(handle)}`, {
    next: { revalidate: 60 },
  });
  if (response.status === 404 || response.status === 410) return null;
  // Throwing keeps the last good version in the ISR cache during an API outage.
  if (!response.ok) throw new HttpError("Link page unavailable", response.status);
  return response.json();
});

// `null` when link pages are closed on this environment.
export async function getCreators({ serverId, limit }: { serverId?: number; limit?: number } = {}): Promise<Creator[] | null> {
  const params = new URLSearchParams();
  if (serverId) params.set("serverId", String(serverId));
  if (limit) params.set("limit", String(limit));
  const query = params.size ? `?${params}` : "";
  const response = await fetch(`${getBaseUrl()}/link-pages${query}`, { next: { revalidate: 300 } }).catch(() => null);
  if (response?.status === 404) return null;
  if (response?.ok) return response.json();
  // Throwing keeps the last good page in the ISR cache.
  throw new HttpError("Creator directory unavailable", response?.status ?? 503);
}

export async function areLinkPagesOpen(): Promise<boolean> {
  const response = await fetch(`${getBaseUrl()}/link-platforms`, { next: { revalidate: 3600 } }).catch(() => null);
  return response?.ok ?? false;
}

export async function getDayOfPlayerCounts(serverId: number): Promise<number[]> {
  // Snapped to a grid so the URL, hence the cache key, stays stable for a few minutes.
  const from = Math.floor((Date.now() - DAY_MS) / STATS_GRID_MS) * STATS_GRID_MS;
  const response = await fetch(
    `${getBaseUrl()}/servers/${serverId}/stats?fromDate=${from}&interval=30%20minutes`,
    { next: { revalidate: 300 } },
  ).catch(() => null);
  if (!response?.ok) return [];

  const stats: ServerStat[] = await response.json();
  return withReadings(stats).map((stat) => stat.playerCount);
}
