"use client";

import { SERIES_COLORS, StatsChart, toChartPoints } from "@/components/chart/stats-chart";
import { clampPeriod, Period, toAllowance, toStatsQuery } from "@/components/stats/period";
import { useAuth } from "@/contexts/auth";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useNow } from "@/hooks/use-now";
import { getGlobalStats } from "@/http/server";
import { useTranslations } from "next-intl";
import { useState } from "react";
import useSWR from "swr";

const MONTH: Period = { kind: "preset", preset: "30d", resolution: "auto" };

export function GlobalChartSection() {
  const t = useTranslations("Home.globalChart");
  const tStats = useTranslations("Stats");
  const { getToken } = useAuth();
  const entitlements = useEntitlements();
  const allowance = toAllowance(entitlements);
  const now = useNow();
  const [selected, setPeriod] = useState<Period>(MONTH);
  const period = clampPeriod(selected, allowance, now);

  const { data, error, isLoading, mutate } = useSWR(
    ["global-stats", period, entitlements.tier],
    () => {
      const { fromDate, toDate, interval } = toStatsQuery(period, Date.now());
      return getGlobalStats(fromDate, toDate, interval, getToken());
    },
    { keepPreviousData: true }
  );

  return (
    <section className="rounded-lg border border-line bg-tile p-3 sm:p-5">
      <h2 className="mb-3 text-xl font-extrabold tracking-tight">{t("title")}</h2>
      <StatsChart
        series={[{ id: "all", label: t("series"), color: SERIES_COLORS[0], points: toChartPoints(error ? [] : (data ?? []), "average") }]}
        period={period}
        onPeriodChange={setPeriod}
        allowance={allowance}
        isLoading={isLoading}
        peakLabel={tStats("seriesMode.peakGlobal")}
        onRetry={error ? () => void mutate() : undefined}
      />
    </section>
  );
}
