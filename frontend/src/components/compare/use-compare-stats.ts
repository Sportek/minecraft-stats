import { Period, toStatsQuery } from "@/components/stats/period";
import { usePeriodState } from "@/components/stats/use-period-state";
import { useAuth } from "@/contexts/auth";
import { getServerStats } from "@/http/server";
import type { ServerStat } from "@/types/server";
import useSWRInfinite from "swr/infinite";

/**
 * Readings of several servers over one period. Each server is cached on its own, under the
 * server page's keys: adding one only asks for that one, the stats route being rate limited.
 */
function useStatsOf(ids: number[], keyOf: (id: number) => unknown[], period: Period) {
  const { getToken } = useAuth();
  const { data, error, isLoading, mutate } = useSWRInfinite<ServerStat[], Error>(
    (index) => (index < ids.length ? keyOf(ids[index]) : null),
    ([, id]: [string, number]) => {
      const { fromDate, toDate, interval } = toStatsQuery(period, Date.now());
      return getServerStats(id, fromDate, toDate, interval, getToken());
    },
    { initialSize: ids.length, parallel: true, revalidateFirstPage: false, revalidateOnFocus: false, keepPreviousData: true }
  );

  return {
    stats: error || !data ? undefined : new Map(data.map((readings, index) => [ids[index], readings])),
    isLoading,
    retry: error ? () => void mutate() : undefined,
  };
}

export function useCompareHistory(ids: number[]) {
  const { period, setPeriod, allowance, entitlements } = usePeriodState();
  const keyOf = (id: number) => ["server-stats", id, period, entitlements.tier];
  return { period, setPeriod, allowance, ...useStatsOf(ids, keyOf, period) };
}

/** Hourly readings of the last 30 days. */
export function useCompareHours(ids: number[]) {
  return useStatsOf(ids, (id) => ["server-week", id], { kind: "preset", preset: "30d", resolution: "1 hour" });
}
