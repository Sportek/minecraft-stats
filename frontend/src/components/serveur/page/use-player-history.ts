import {
  clampPeriod,
  DEFAULT_PERIOD,
  earliestSelectable,
  Period,
  periodBounds,
  periodRangeMs,
  toAllowance,
  toStatsQuery,
} from "@/components/stats/period";
import { useAuth } from "@/contexts/auth";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useNow } from "@/hooks/use-now";
import { getServerStats } from "@/http/server";
import type { ServerStat } from "@/types/server";
import { useState } from "react";
import useSWR from "swr";

/** `shift` moves the range into the past, to read the one that came before it. */
const fetchStats = (serverId: number, period: Period, token: string | null, shift = 0) => {
  const { fromDate, toDate, interval } = toStatsQuery(period, Date.now());
  const from = fromDate === undefined ? undefined : fromDate - shift;
  return getServerStats(serverId, from, toDate - shift, interval, token);
};

export function usePlayerHistory(serverId: number) {
  const { getToken } = useAuth();
  const [selectedPeriod, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const entitlements = useEntitlements();
  const allowance = toAllowance(entitlements);

  // Derived rather than stored: signing out narrows the tier, and the chosen period
  // has to fall back with it or the chart answers 400.
  const now = useNow();
  const period = clampPeriod(selectedPeriod, allowance, now);

  const { data, error, isLoading, mutate } = useSWR<ServerStat[], Error>(
    ["server-stats", serverId, period, entitlements.tier],
    () => fetchStats(serverId, period, getToken()),
    { refreshInterval: 1000 * 60 * 2, keepPreviousData: true }
  );

  // The range before this one feeds the hover card only: asked for on first hover,
  // and not at all when it starts before what the tier can read.
  const [wantsPrevious, setWantsPrevious] = useState(false);
  const span = periodRangeMs(period);
  const earliest = now === null ? null : earliestSelectable(allowance, now);
  const bounds = now === null ? null : periodBounds(period, now, 0);
  const hasPrevious = span !== null && bounds !== null && (earliest === null || bounds.from - span >= earliest);
  const { data: previousData } = useSWR<ServerStat[], Error>(
    wantsPrevious && hasPrevious ? ["server-stats-previous", serverId, period, entitlements.tier] : null,
    () => fetchStats(serverId, period, getToken(), span ?? 0),
    { shouldRetryOnError: false }
  );

  return {
    period,
    setPeriod,
    allowance,
    entitlements,
    // After a failure SWR still holds the previous range: never draw it under the new one.
    stats: error ? [] : (data ?? []),
    previous: span === null || !previousData ? undefined : { stats: previousData, shift: span },
    wantPrevious: () => setWantsPrevious(true),
    isLoading,
    retry: error ? () => void mutate() : undefined,
  };
}
