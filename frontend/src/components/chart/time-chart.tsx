"use client";

import { BRAND_LOGO } from "@/lib/brand";
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { KeyboardEvent, PointerEvent, useId, useState } from "react";
import {
  bucketDateFormat,
  ChartPoint,
  nearestIndex,
  niceScale,
  pointAt,
  splitAtGaps,
  summarize,
  tickFormat,
  timeTicks,
} from "./math";

export interface ChartSeries {
  id: number | string;
  label: string;
  color: string;
  points: ChartPoint[];
}

interface TimeChartProps {
  series: ChartSeries[];
  from: number;
  to: number;
  bucketMs: number;
  focusedId?: ChartSeries["id"];
  previous?: ChartPoint[];
  onInspect?: () => void;
  /** The range ends now: the last reading of each line is the live one. */
  isLive: boolean;
}

const TOP = 36;
const BOTTOM = 28;
const PHONE_WIDTH = 500;

const useWidth = () => {
  const [width, setWidth] = useState(0);
  const measure = (element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  };
  return [width, measure] as const;
};

export function TimeChart({ series, from, to, bucketMs, focusedId, previous, onInspect, isLive }: TimeChartProps) {
  const t = useTranslations("Stats.chart");
  const locale = useLocale();
  const format = useFormatter();
  const gradientId = useId();
  const [width, measure] = useWidth();
  const [hoveredTime, setHoveredTime] = useState<number | null>(null);

  const isPhone = width < PHONE_WIDTH;
  const height = isPhone ? 270 : 360;
  const left = isPhone ? 0 : 46;
  const right = isPhone ? 8 : 60;
  const bottom = height - BOTTOM;
  const plotWidth = Math.max(0, width - left - right);

  const focused = series.length === 1 ? series[0] : series.find((entry) => entry.id === focusedId);
  const longest = series.reduce((best, entry) => (entry.points.length > best.points.length ? entry : best), series[0]);
  const highest = Math.max(0, ...series.flatMap((entry) => entry.points.map((point) => point.peak)));
  const scale = niceScale(highest * 1.02);

  const x = (time: number) => left + ((time - from) / Math.max(1, to - from)) * plotWidth;
  const y = (value: number) => bottom - (value / scale.max) * (bottom - TOP);
  const path = (points: ChartPoint[]) =>
    "M" + points.map((point) => `${x(point.time).toFixed(1)} ${y(point.value).toFixed(1)}`).join("L");

  const compact = (value: number) => new Intl.NumberFormat(locale, { notation: "compact" }).format(value);
  const number = (value: number) => format.number(Math.round(value));

  const focus = focused && focused.points.length > 0 ? summarize(focused.points) : null;
  const hovered = hoveredTime === null || !longest?.points.length ? null : longest.points[nearestIndex(longest.points, hoveredTime)];

  const inspect = (time: number) => {
    setHoveredTime(time);
    onInspect?.();
  };

  const followPointer = (event: PointerEvent<SVGSVGElement>) => {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
    inspect(from + ((offset - left) / Math.max(1, plotWidth)) * (to - from));
  };

  const step = (event: KeyboardEvent<SVGSVGElement>) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction || !longest?.points.length) return;
    event.preventDefault();
    const current = hovered ? longest.points.indexOf(hovered) : longest.points.length;
    const next = Math.max(0, Math.min(longest.points.length - 1, current + direction));
    inspect(longest.points[next].time);
  };

  const change = (ratio: number) => (
    <span className={ratio < 0 ? "font-bold text-red-700 dark:text-red-400" : "font-bold text-green-700 dark:text-green-400"}>
      {ratio < 0 ? "▼" : "▲"} {format.number(Math.abs(ratio), { style: "percent", maximumFractionDigits: 1 })}
    </span>
  );

  const tooltip = () => {
    if (!hovered) return null;
    const share = Math.max(0, Math.min(1, (x(hovered.time) - left) / Math.max(1, plotWidth)));
    const before = previous && pointAt(previous, hovered.time, bucketMs);
    const rows = series
      .map((entry) => ({ entry, point: pointAt(entry.points, hovered.time, bucketMs / 2) }))
      .flatMap(({ entry, point }) => (point ? [{ entry, point }] : []))
      .sort((a, b) => b.point.value - a.point.value);

    return (
      <div
        aria-live="polite"
        className="pointer-events-none absolute top-0 z-10 min-w-52 max-w-full rounded-lg border border-line bg-tile px-3 py-2.5 text-sm text-ink shadow-lg"
        style={{ left: `${share * 100}%`, transform: `translateX(-${share * 100}%)` }}
      >
        <p className="text-ink-muted">{format.dateTime(new Date(hovered.time), bucketDateFormat(bucketMs))}</p>
        {series.length === 1 && focus ? (
          <>
            <p className="mb-1.5 mt-0.5 text-2xl font-extrabold tabular-nums">{number(hovered.value)}</p>
            <dl className="divide-y divide-line border-t border-line whitespace-nowrap [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:py-1">
              <div>
                <dt className="text-ink-muted">{t("vsAverage")}</dt>
                <dd>{change(hovered.value / (focus.average || 1) - 1)}</dd>
              </div>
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

  const drawSeries = (entry: ChartSeries, index: number) => {
    const faded = focused !== undefined && entry !== focused;
    const last = entry.points.at(-1);
    const isLast = last && to - last.time < bucketMs * 2;
    return (
      <g key={entry.id} opacity={faded ? 0.28 : 1} style={{ color: entry.color }}>
        <linearGradient id={`${gradientId}-${index}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity={series.length === 1 || entry === focused ? 0.38 : 0.1} />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        {splitAtGaps(entry.points, bucketMs).map((segment) => (
          <g key={segment[0].time}>
            {!faded && (
              <path
                d={`${path(segment)}L${x(segment[segment.length - 1].time)} ${bottom}L${x(segment[0].time)} ${bottom}Z`}
                fill={`url(#${gradientId}-${index})`}
              />
            )}
            <path d={path(segment)} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        ))}
        {isLive && isLast && !faded && (
          <rect
            className="motion-safe:animate-pulse"
            x={x(last.time) - 5}
            y={y(last.value) - 5}
            width="10"
            height="10"
            fill="currentColor"
            stroke="var(--page)"
            strokeWidth="2"
          />
        )}
      </g>
    );
  };

  const peakMarker = () => {
    if (!focus) return null;
    const px = x(focus.peak.time);
    const py = y(focus.peak.peak);
    let anchor: "start" | "middle" | "end" = "middle";
    if (px < left + 60) anchor = "start";
    else if (px > width - 70) anchor = "end";
    return (
      <g>
        <line x1={px} x2={px} y1={py} y2={bottom} stroke="var(--gold)" strokeWidth="1.5" opacity="0.75" />
        <rect x={px - 4.5} y={py - 4.5} width="9" height="9" fill="var(--gold)" stroke="var(--page)" strokeWidth="2" />
        <text x={px} y={py - 12} textAnchor={anchor} className="fill-ink font-bold" stroke="var(--page)" strokeWidth="4" paintOrder="stroke">
          <tspan className="fill-ink-muted font-medium">{t("peak")}</tspan> {number(focus.peak.peak)}
        </text>
      </g>
    );
  };

  const averageLine = () => {
    if (!focus || isPhone) return null;
    const level = y(focus.average);
    return (
      <g className="fill-ink-muted text-xs">
        <line x1={left} x2={width - right + 6} y1={level} y2={level} stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" strokeDasharray="0 7" opacity="0.7" />
        <text x={width - right + 10} y={level - 1}>{t("average")}</text>
        <text x={width - right + 10} y={level + 13}>{number(focus.average)}</text>
      </g>
    );
  };

  const steps = Array.from({ length: Math.round(scale.max / scale.step) + 1 }, (_, index) => index * scale.step);

  return (
    <div ref={measure} className="relative" style={{ minHeight: height || undefined }}>
      {width > 0 && (
        <>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={t("label", { names: series.map((entry) => entry.label).join(", ") })}
            tabIndex={0}
            className="block touch-pan-y overflow-visible text-[13px] tabular-nums outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
            onPointerMove={followPointer}
            onPointerDown={followPointer}
            onPointerLeave={() => setHoveredTime(null)}
            onBlur={() => setHoveredTime(null)}
            onKeyDown={step}
          >
            {steps.map((value) => (
              <g key={value}>
                <line x1={left} x2={width - right} y1={y(value)} y2={y(value)} stroke="var(--chart-grid)" />
                {!isPhone && (
                  <text x={left - 9} y={y(value) + 4} textAnchor="end" className="fill-ink-muted">
                    {compact(value)}
                  </text>
                )}
              </g>
            ))}
            {isPhone && (
              <text x="0" y={TOP - 6} className="fill-ink-muted text-xs">
                {compact(scale.max)}
              </text>
            )}
            {timeTicks(from, to, plotWidth)
              .filter((tick) => x(tick.time) >= left + (isPhone ? 20 : 0) && x(tick.time) <= width - right - (isPhone ? 20 : 0))
              .map((tick) => (
                <text key={tick.time} x={x(tick.time)} y={height - 6} textAnchor="middle" className="fill-ink-muted">
                  {format.dateTime(new Date(tick.time), tickFormat(tick.unit))}
                </text>
              ))}
            <g>{series.map(drawSeries)}</g>
            {averageLine()}
            {peakMarker()}
            {hovered && (
              <g>
                <line x1={x(hovered.time)} x2={x(hovered.time)} y1={TOP - 10} y2={bottom} stroke="var(--ink-muted)" />
                {series.map((entry) => {
                  const point = pointAt(entry.points, hovered.time, bucketMs / 2);
                  if (!point) return null;
                  return (
                    <rect
                      key={entry.id}
                      x={x(point.time) - 5}
                      y={y(point.value) - 5}
                      width="10"
                      height="10"
                      fill={entry.color}
                      stroke="var(--page)"
                      strokeWidth="2.5"
                    />
                  );
                })}
              </g>
            )}
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute flex items-center gap-1.5 text-xs font-bold text-ink opacity-60"
            style={{ left: left + 8, bottom: BOTTOM + 6 }}
          >
            <Image src={BRAND_LOGO} alt="" width={16} height={16} />
            Minecraft Stats
          </div>
          {tooltip()}
        </>
      )}
    </div>
  );
}
