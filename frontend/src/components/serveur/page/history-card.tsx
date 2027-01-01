"use client";

import { SERIES_COLORS, StatsChart, toChartPoints } from "@/components/chart/stats-chart";
import { SeriesMode, SeriesModeToggle } from "@/components/stats/series-mode-toggle";
import type { Server } from "@/types/server";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { comparePath } from "@/lib/compare-url";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { groupClass, linkClass, ruleClass } from "./panel";
import type { usePlayerHistory } from "./use-player-history";

export function HistoryCard({ server, history }: Readonly<{ server: Server; history: ReturnType<typeof usePlayerHistory> }>) {
  const t = useTranslations("Servers.detail");
  const [seriesMode, setSeriesMode] = useState<SeriesMode>("average");
  const { previous } = history;

  return (
    <section className={cn(groupClass, ruleClass, "sm:p-5")}>
      <h2 className="sr-only">{t("historyTitle")}</h2>
      <StatsChart
        series={[{ id: server.id, label: server.name, color: SERIES_COLORS[0], points: toChartPoints(history.stats, seriesMode) }]}
        period={history.period}
        onPeriodChange={history.setPeriod}
        allowance={history.allowance}
        since={new Date(server.createdAt).getTime()}
        previous={previous && toChartPoints(previous.stats, seriesMode).map((point) => ({ ...point, time: point.time + previous.shift }))}
        onInspect={history.wantPrevious}
        isLoading={history.isLoading}
        onRetry={history.retry}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Link href={comparePath([server])} prefetch={false} rel="nofollow" className={linkClass}>
          {t("compare")}
        </Link>
        <SeriesModeToggle value={seriesMode} onChange={setSeriesMode} />
      </div>
    </section>
  );
}
