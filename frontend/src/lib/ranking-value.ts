import type { RankingEntry, RankingSort } from "@/http/rankings";
import { isRecentlyPinged } from "@/utils/server-freshness";

/** The figure a ranking is sorted on. A server not pinged lately has nobody online. */
export function rankedValue(sort: RankingSort, { server, growthStat, monthlyVoteCount }: RankingEntry) {
  if (sort === "trending") return growthStat?.weeklyGrowth ?? 0;
  if (sort === "votes") return monthlyVoteCount;
  if (sort === "peak") return server.peakPlayerCount ?? 0;
  return isRecentlyPinged(server.lastStatsAt ?? null, Date.now()) ? (server.lastPlayerCount ?? 0) : 0;
}
