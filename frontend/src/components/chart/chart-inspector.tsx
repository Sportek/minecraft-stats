"use client";

import { PixelArrow } from "@/components/ui/pixel-arrow";
import { useTranslations } from "next-intl";
import { KeyboardEvent, PointerEvent, useState } from "react";
import { bucketDateFormat, ChartPoint, nearestIndex, pointAt } from "./math";
import type { ChartSeries } from "./time-chart";
import { useLocalFormatter } from "./use-local-formatter";

interface ChartInspectorProps {
  series: ChartSeries[];
  width: number;
  height: number;
  top: number;
  bottom: number;
  x: (time: number) => number;
  y: (value: number) => number;
  left: number;
  plotWidth: number;
  from: number;
  to: number;
  bucketMs: number;
  /** Average of the single or focused series. */
  average?: number;
  previous?: ChartPoint[];
  onInspect?: () => void;
}

/** Pointer and keyboard reading of the chart, kept apart so that the lines are not redrawn on every move. */
export function ChartInspector(props: ChartInspectorProps) {
  const { series, width, height, top, bottom, x, y, left, plotWidth, from, to, bucketMs, average, previous, onInspect } = props;
  const t = useTranslations("Stats.chart");
  const format = useLocalFormatter();
  const [inspected, setInspected] = useState<{ time: number; byKeyboard: boolean } | null>(null);

  const longest = series.reduce((best, entry) => (entry.points.length > best.points.length ? entry : best), series[0]);
  const hovered = inspected && longest.points.length ? longest.points[nearestIndex(longest.points, inspected.time)] : null;
  const rows = hovered
    ? series
        .flatMap((entry) => {
          const point = pointAt(entry.points, hovered.time, bucketMs / 2);
          return point ? [{ entry, point }] : [];
        })
        .sort((a, b) => b.point.value - a.point.value)
    : [];

  const inspect = (index: number, byKeyboard: boolean) => {
    setInspected({ time: longest.points[index].time, byKeyboard });
    onInspect?.();
  };

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!longest.points.length) return;
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
    inspect(nearestIndex(longest.points, from + ((offset - left) / Math.max(1, plotWidth)) * (to - from)), false);
  };

  const step = (event: KeyboardEvent) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction || !longest.points.length) return;
    event.preventDefault();
    const current = hovered ? longest.points.indexOf(hovered) : longest.points.length;
    inspect(Math.max(0, Math.min(longest.points.length - 1, current + direction)), true);
  };

  const number = (value: number) => format.number(Math.round(value));
  const date = (time: number) =>
    format.date(time, bucketDateFormat(bucketMs, new Date(from).getFullYear() !== new Date(to).getFullYear()));

  const change = (ratio: number) => (
    <span className={ratio < 0 ? "font-bold text-red-700 dark:text-red-400" : "font-bold text-green-700 dark:text-green-400"}>
      <PixelArrow name={ratio < 0 ? "trend-down" : "trend-up"} className="mr-1 inline size-2" />
      <span className="sr-only">{ratio < 0 ? "−" : "+"}</span>
      {format.number(Math.abs(ratio), { style: "percent", maximumFractionDigits: 1 })}
    </span>
  );

  const card = () => {
    if (!hovered) return null;
    const share = Math.max(0, Math.min(1, (x(hovered.time) - left) / Math.max(1, plotWidth)));
    const before = previous && pointAt(previous, hovered.time, bucketMs);
    // Beside the cursor so that it does not hide the neighbouring readings; a narrow chart has no room for that.
    const beside = share > 0.5 ? "translateX(calc(-100% - 14px))" : "translateX(14px)";
    const shift = width < 500 ? `translateX(-${share * 100}%)` : beside;
    return (
      <div
        className="pointer-events-none absolute top-0 z-10 min-w-56 max-w-full rounded-lg border border-line bg-tile px-3 py-2.5 text-sm text-ink shadow-lg"
        style={{ left: width < 500 ? `${share * 100}%` : x(hovered.time), transform: shift }}
      >
        <p className="text-ink-muted">{date(hovered.time)}</p>
        {series.length === 1 ? (
          <>
            <p className="mb-1.5 mt-0.5 text-2xl font-extrabold tabular-nums">{number(hovered.value)}</p>
            <dl className="divide-y divide-line whitespace-nowrap border-t border-line [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:py-1">
              {average !== undefined && average > 0 && (
                <div>
                  <dt className="text-ink-muted">{t("vsAverage")}</dt>
                  <dd>{change(hovered.value / average - 1)}</dd>
                </div>
              )}
              {before && before.value > 0 && (
                <div>
                  <dt className="text-ink-muted">{t("vsPrevious")}</dt>
                  <dd>{change(hovered.value / before.value - 1)}</dd>
                </div>
              )}
              <div>
                <dt className="text-ink-muted">{t("bucketPeak")}</dt>
                <dd className="font-bold tabular-nums">{number(hovered.peak)}</dd>
              </div>
            </dl>
          </>
        ) : (
          <ul className="mt-1.5 space-y-1">
            {rows.map(({ entry, point }) => (
              <li key={entry.id} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 shrink-0" style={{ background: entry.color }} />
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                <strong className="tabular-nums">{number(point.value)}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div
      role="application"
      aria-label={t("label", { names: series.map((entry) => entry.label).join(", ") })}
      tabIndex={0}
      className="absolute inset-0 touch-pan-y rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
      onPointerMove={followPointer}
      onPointerDown={followPointer}
      // A finger lifting also "leaves": the card stays until the reader taps elsewhere.
      onPointerLeave={(event) => event.pointerType !== "touch" && setInspected(null)}
      onBlur={() => setInspected(null)}
      onKeyDown={step}
    >
      {hovered && (
        <svg width={width} height={height} aria-hidden="true" className="pointer-events-none block overflow-visible">
          <line x1={x(hovered.time)} x2={x(hovered.time)} y1={top} y2={bottom} stroke="var(--ink-muted)" />
          {rows.map(({ entry, point }) => (
            <rect key={entry.id} x={x(point.time) - 5} y={y(point.value) - 5} width="10" height="10" fill={entry.color} stroke="var(--page)" strokeWidth="2.5" />
          ))}
        </svg>
      )}
      {card()}
      <p aria-live="polite" className="sr-only">
        {inspected?.byKeyboard && rows.length > 0 && hovered
          ? `${date(hovered.time)}: ${rows.map(({ entry, point }) => `${entry.label} ${number(point.value)}`).join(", ")}`
          : ""}
      </p>
    </div>
  );
}
