"use client";

import { BRAND_LOGO } from "@/lib/brand";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import { ChartInspector } from "./chart-inspector";
import {
  ChartPoint,
  niceScale,
  splitAtGaps,
  summarize,
  tickFormat,
  timeTicks,
} from "./math";
import { useLocalFormatter } from "./use-local-formatter";
import { useWidth } from "./use-width";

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
  /** Left out, the chart is bare: no peak nor average. */
  peakLabel?: string;
}

const TOP = 36;
const BOTTOM = 28;
const PHONE_WIDTH = 500;
const TAG_WIDTH = 140;
const TAG_HEIGHT = 34;

export function TimeChart({ series, from, to, bucketMs, focusedId, previous, onInspect, isLive, peakLabel }: TimeChartProps) {
  const t = useTranslations("Stats.chart");
  const locale = useLocale();
  const format = useLocalFormatter();
  const gradientId = useId();
  const [width, measure] = useWidth();

  const isPhone = width < PHONE_WIDTH;
  const height = isPhone ? 270 : 360;
  const left = isPhone ? 0 : 46;
  const right = isPhone ? 8 : 60;
  const bottom = height - BOTTOM;
  const plotWidth = Math.max(0, width - left - right);

  const focused = series.length === 1 ? series[0] : series.find((entry) => entry.id === focusedId);
  const highest = Math.max(0, ...series.flatMap((entry) => entry.points.map((point) => point.peak)));
  const scale = niceScale(highest * 1.02);

  const x = (time: number) => left + ((time - from) / Math.max(1, to - from)) * plotWidth;
  const y = (value: number) => bottom - (value / scale.max) * (bottom - TOP);
  const path = (points: ChartPoint[]) =>
    "M" +
    points.map((point) => `${x(point.time).toFixed(1)} ${y(point.value).toFixed(1)}`).join("L") +
    // A lone reading has no segment to draw: the zero-length stroke shows its round cap.
    (points.length === 1 ? "h0" : "");

  const compact = (value: number) => new Intl.NumberFormat(locale, { notation: "compact" }).format(value);
  const number = (value: number) => format.number(Math.round(value));

  const focus = focused && focused.points.length > 0 ? summarize(focused.points) : null;
  const drawSeries = (entry: ChartSeries, index: number) => {
    const faded = focused !== undefined && entry !== focused;
    const last = entry.points.at(-1);
    // The hourly rollup trails the clock by up to a few hours.
    const isLast = last && to - last.time < Math.max(bucketMs * 2, 3 * 60 * 60_000);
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
    if (!focus || !peakLabel) return null;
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
          <tspan className="fill-ink-muted font-medium">{peakLabel}</tspan> {number(focus.peak.peak)}
        </text>
      </g>
    );
  };

  const averageLine = () => {
    if (!focus || !peakLabel || isPhone) return null;
    const level = y(focus.average);
    return (
      <g className="fill-ink-muted text-xs">
        <line x1={left} x2={width - right + 6} y1={level} y2={level} stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" strokeDasharray="0 7" opacity="0.7" />
        <text x={width - right + 10} y={level - 1}>{t("average")}</text>
        <text x={width - right + 10} y={level + 13}>{number(focus.average)}</text>
      </g>
    );
  };

  // The logo tag moves to the top when a line would run through its text.
  const isTagCovered = series.some((entry) =>
    entry.points.some((point) => x(point.time) < left + TAG_WIDTH && y(point.value) > bottom - TAG_HEIGHT)
  );
  const isPeakOnTheRight = focus !== null && x(focus.peak.time) > width - right - TAG_WIDTH - 60;
  const tagPosition = () => {
    if (!isTagCovered) return { left: left + 8, bottom: BOTTOM + 6 };
    return isPeakOnTheRight ? { left: left + 8, top: 0 } : { right: right, top: 0 };
  };

  const steps = Array.from({ length: Math.round(scale.max / scale.step) + 1 }, (_, index) => index * scale.step);

  return (
    <div className="@container">
      <div ref={measure} className="relative min-h-[270px] @min-[500px]:min-h-[360px]">
        {width > 0 && (
          <>
            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="block overflow-visible text-[13px] tabular-nums">
              {/* The first bucket starts before the range: keep it off the axis. */}
              <clipPath id={`${gradientId}-plot`}>
                <rect x={left} y="0" width={plotWidth + 6} height={height} />
              </clipPath>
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
                    {format.date(tick.time, tickFormat(tick.unit))}
                  </text>
                ))}
              <g clipPath={`url(#${gradientId}-plot)`}>{series.map(drawSeries)}</g>
              {averageLine()}
              {peakMarker()}
            </svg>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute flex items-center gap-1.5 text-xs font-bold text-ink opacity-60"
              style={tagPosition()}
            >
              <Image src={BRAND_LOGO} alt="" width={16} height={16} />
              Minecraft Stats
            </div>
            <ChartInspector
              series={series}
              width={width}
              height={height}
              top={TOP - 10}
              bottom={bottom}
              x={x}
              y={y}
              left={left}
              plotWidth={plotWidth}
              from={from}
              to={to}
              bucketMs={bucketMs}
              average={focus?.average}
              previous={previous}
              onInspect={onInspect}
            />
          </>
        )}
      </div>
    </div>
  );
}
