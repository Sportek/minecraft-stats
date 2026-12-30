import { toStatsQuery } from "@/components/stats/period";
import { useAuth } from "@/contexts/auth";
import { getServerStats } from "@/http/server";
import useSWR from "swr";

export const WEEK_PERIOD = { kind: "preset", preset: "30d", resolution: "1 hour" } as const;
export const weekStatsKey = (serverId: number) => ["server-week", serverId];

/** Hourly readings of the last 30 days, what the weekly heat map is built from. */
export function useWeekStats(serverId: number) {
  const { getToken } = useAuth();
  const { data, error, mutate } = useSWR(
    weekStatsKey(serverId),
    () => {
      const { fromDate, toDate, interval } = toStatsQuery(WEEK_PERIOD, Date.now());
      return getServerStats(serverId, fromDate, toDate, interval, getToken());
    },
    { revalidateOnFocus: false }
  );
  return { stats: data, retry: error ? () => void mutate() : undefined };
}
