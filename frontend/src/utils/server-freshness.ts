// `lastStatsAt` only advances when a ping succeeds; the API uses the same window to rank.
const STALE_AFTER_MS = 30 * 60_000;

export const isRecentlyPinged = (lastStatsAt: Date | string | null, now: number) =>
  !!lastStatsAt && now - new Date(lastStatsAt).getTime() < STALE_AFTER_MS;
