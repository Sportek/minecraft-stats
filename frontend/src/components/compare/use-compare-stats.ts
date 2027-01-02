import { weekStatsKey, WEEK_PERIOD } from "@/components/serveur/page/use-week-stats";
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
    // SWR shares the whole list between hooks with the same first key: the first page
    // stands for the set of servers and asks for nothing.
    (index) => {
      if (index > ids.length) return null;
      return index === 0 ? ["compare-set", ids.join(), ...keyOf(0)] : keyOf(ids[index - 1]);
    },
    ([name, id]: [string, number]) => {
      if (name === "compare-set") return [];
      const { fromDate, toDate, interval } = toStatsQuery(period, Date.now());
      return getServerStats(id, fromDate, toDate, interval, getToken());
    },
    { initialSize: ids.length + 1, parallel: true, revalidateFirstPage: false, revalidateOnFocus: false, keepPreviousData: true }
  );

  return {
    stats: error || !data ? undefined : new Map(data.slice(1).map((readings, index) => [ids[index], readings])),
    isLoading,
    // Only what failed is asked again: every call counts against the rate limit.
    retry: error ? () => void mutate(undefined, { revalidate: (page) => page === undefined }) : undefined,
  };
}

export function useCompareHistory(ids: number[]) {
  const { period, setPeriod, allowance, entitlements } = usePeriodState();
  const keyOf = (id: number) => ["server-stats", id, period, entitlements.tier];
  return { period, setPeriod, allowance, ...useStatsOf(ids, keyOf, period) };
}

/** Hourly readings of the last 30 days. */
export function useCompareHours(ids: number[]) {
  return useStatsOf(ids, weekStatsKey, WEEK_PERIOD);
}
