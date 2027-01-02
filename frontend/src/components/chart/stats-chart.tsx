"use client";

import { Allowance, effectiveResolution, historyStart, movePeriod, Period, periodBounds, rangePeriod, RESOLUTION_MS } from "@/components/stats/period";
import { SeriesMode } from "@/components/stats/series-mode-toggle";
import { BlockButton } from "@/components/ui/block-button";
import { Spinner } from "@/components/ui/spinner";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import { ServerStat } from "@/types/server";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ChartPoint } from "./math";
import { PeriodToolbar } from "./period-toolbar";
import { RangeBar } from "./range-bar";
import { ChartSeries, TimeChart } from "./time-chart";

export const SERIES_COLORS = ["var(--data)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export const toChartPoints = (stats: ServerStat[], mode: SeriesMode): ChartPoint[] =>
  stats.map((stat) => {
    // Older cached responses have no peak yet.
    const peak = stat.peakPlayerCount ?? stat.playerCount;
    return { time: new Date(stat.createdAt).getTime(), value: mode === "peak" ? peak : stat.playerCount, peak };
  });

interface StatsChartProps {
  series: ChartSeries[];
  period: Period;
  onPeriodChange: (period: Period) => void;
  allowance: Allowance;
  /** First reading available, when the caller knows it. */
  since?: number;
  previous?: ChartPoint[];
  onInspect?: () => void;
  isLoading: boolean;
  /** Set when the request failed. */
  onRetry?: () => void;
  peakLabel?: string;
  /** Lets the caller draw its own legend: the built-in one is left out. */
  focus?: { id: ChartSeries["id"] | undefined };
}

export function StatsChart({ series, period, onPeriodChange, allowance, since, previous, onInspect, isLoading, onRetry, peakLabel, focus }: StatsChartProps) {
  const t = useTranslations("Stats.chart");
  const now = useNow();
  const [focusedId, setFocusedId] = useState<ChartSeries["id"]>();

  if (now === null) return <div className="h-96 animate-pulse rounded-md bg-panel" />;

  const bucketMs = RESOLUTION_MS[effectiveResolution(period)];
  const earliest = historyStart(allowance, now, since);
  const bounds = periodBounds(period, now, earliest);
  const times = series.flatMap((entry) => entry.points.map((point) => point.time));
  const isAll = period.kind === "preset" && period.preset === "all";
  const from = isAll && times.length > 0 ? times.reduce((low, time) => Math.min(low, time)) : bounds.from;
  const to = bounds.to;
  const min = Math.min(earliest, from);
  const visible = series.map((entry) => ({
    ...entry,
    points: entry.points.filter((point) => point.time >= from - bucketMs && point.time <= to + bucketMs),
  }));
  const isEmpty = visible.every((entry) => entry.points.length === 0);
  const wantedId = focus ? focus.id : focusedId;
  const focused = series.some((entry) => entry.id === wantedId) ? wantedId : undefined;

  return (
    <div className="space-y-4">
      <PeriodToolbar period={period} from={from} to={to} earliest={min} now={now} allowance={allowance} onChange={onPeriodChange} />

      {series.length > 1 && !focus && (
        <ul className="flex flex-wrap gap-2">
          {series.map((entry) => (
            <li key={entry.id} className="max-w-full">
              <button
                type="button"
                aria-pressed={entry.id === focused}
                onClick={() => setFocusedId(entry.id === focused ? undefined : entry.id)}
                className={cn(
                  "flex max-w-full items-center gap-2 rounded-md border border-line px-3 py-2 text-sm font-semibold hover:bg-panel focus-visible:outline-2 focus-visible:outline-ring",
                  entry.id === focused && "border-ink ring-1 ring-ink"
                )}
              >
                <span aria-hidden="true" className="size-2.5 shrink-0" style={{ background: entry.color }} />
                <span className="truncate">{entry.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <TimeChart series={visible} from={from} to={to} bucketMs={bucketMs} focusedId={focused} previous={previous} onInspect={onInspect} isLive={now - to < bucketMs} peakLabel={peakLabel ?? t("peak")} />
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60">
            <Spinner size="md" />
          </div>
        )}
        {onRetry && !isLoading && (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 text-sm">
            <p>{t("error")}</p>
            <BlockButton variant="stone" size="sm" onClick={onRetry}>
              {t("retry")}
            </BlockButton>
          </div>
        )}
        {isEmpty && !isLoading && !onRetry && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-ink-muted">{t("empty")}</p>
        )}
      </div>

      <RangeBar
        from={from}
        to={to}
        min={min}
        max={now}
        onCommit={(start, end) => onPeriodChange(rangePeriod(start, end, min, now, period.resolution))}
        onStep={(direction) => onPeriodChange(movePeriod(period, direction, now, min))}
      />
    </div>
  );
}
