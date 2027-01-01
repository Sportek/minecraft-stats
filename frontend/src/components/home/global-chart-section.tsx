"use client";

import { SERIES_COLORS, toChartPoints } from "@/components/chart/stats-chart";
import { TimeChart } from "@/components/chart/time-chart";
import { RESOLUTION_MS } from "@/components/stats/period";
import { BlockButton } from "@/components/ui/block-button";
import { useNow } from "@/hooks/use-now";
import { groupClass } from "@/components/serveur/page/panel";
import { getGlobalStats } from "@/http/server";
import { cn } from "@/lib/utils";
import { useFormatter, useTranslations } from "next-intl";
import useSWR from "swr";

const RESOLUTION = "6 hours";
const MONTH_MS = 30 * 24 * 60 * 60_000;

export function GlobalChartSection({ playersOnline }: Readonly<{ playersOnline: number | undefined }>) {
  const t = useTranslations("Home.globalChart");
  const format = useFormatter();
  const now = useNow();
  const { data, error, mutate } = useSWR("global-stats-month", () =>
    getGlobalStats(Date.now() - MONTH_MS, Date.now(), RESOLUTION, null)
  );

  return (
    <section className={cn(groupClass, "sm:p-5")}>
      <div className="mb-5 sm:mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">{t("title")}</h2>
          <p className="text-sm text-ink-muted">{t("period")}</p>
        </div>
        {playersOnline !== undefined && <b className="text-2xl font-extrabold tabular-nums">{format.number(playersOnline)}</b>}
      </div>
      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <p>{t("error")}</p>
          <BlockButton size="sm" variant="stone" onClick={() => void mutate()}>
            {t("retry")}
          </BlockButton>
        </div>
      )}
      {now === null || !data ? (
        !error && <div className="h-90 animate-pulse rounded-md bg-panel" />
      ) : (
        <TimeChart
          series={[{ id: "all", label: t("series"), color: SERIES_COLORS[0], points: toChartPoints(data, "average") }]}
          from={now - MONTH_MS}
          to={now}
          bucketMs={RESOLUTION_MS[RESOLUTION]}
          isLive
        />
      )}
    </section>
  );
}
