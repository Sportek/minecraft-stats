"use client";

import { niceScale } from "@/components/chart/math";
import { useWidth } from "@/components/chart/use-width";
import { useFormatter, useTranslations } from "next-intl";
import { KeyboardEvent, PointerEvent, useId, useState } from "react";
import type { Bucket } from "./buckets";

const HEIGHT = 190;
const LEFT = 34;
const TOP = 10;
const BOTTOM = HEIGHT - 24;
const MAX_BAR = 44;
const LABEL_SPACE = 64;

interface BarChartProps {
  buckets: Bucket[];
  isWeekly: boolean;
  label: string;
  color: string;
}

export function BarChart({ buckets, isWeekly, label, color }: Readonly<BarChartProps>) {
  const t = useTranslations("ServerClicks.chart");
  const format = useFormatter();
  const hatchId = useId();
  const [width, measure] = useWidth();
  const [inspected, setInspected] = useState<number | null>(null);

  const slot = Math.max(0, width - LEFT) / buckets.length;
  const gap = slot > 12 ? 3 : 1;
  const barWidth = Math.max(1.5, Math.min(slot - gap, MAX_BAR));
  // Headroom above the highest bar, and an even top so that the middle line reads as a whole number.
  const highest = Math.max(...buckets.map((bucket) => bucket.value ?? 0));
  const top = niceScale(Math.max(4, highest * 1.05)).max;
  const max = top + (top % 2);
  const y = (value: number) => BOTTOM - (value / max) * (BOTTOM - TOP);
  const center = (index: number) => LEFT + (index + 0.5) * slot;
  const date = (time: number, weekday?: "short") =>
    format.dateTime(new Date(time), { day: "numeric", month: "short", weekday, timeZone: "UTC" });

  const firstTracked = buckets.findIndex((bucket) => bucket.value !== null);
  const untracked = firstTracked * slot;
  const labelEvery = Math.ceil(buckets.length / Math.max(1, Math.floor((width - LEFT) / LABEL_SPACE)));
  // The series can have shrunk since the last inspection.
  const active = inspected !== null && inspected < buckets.length ? inspected : null;

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left - LEFT;
    setInspected(Math.max(0, Math.min(buckets.length - 1, Math.floor(offset / slot))));
  };

  const step = (event: KeyboardEvent) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    setInspected(Math.max(0, Math.min(buckets.length - 1, (active ?? buckets.length) + direction)));
  };

  const reading = (index: number) => {
    const { from, to, value } = buckets[index];
    const period = isWeekly ? `${date(from)} – ${date(to)}` : date(from, "short");
    const isToday = !isWeekly && index === buckets.length - 1;
    return {
      period: isToday ? t("today", { date: period }) : period,
      value: value === null ? t("untracked") : format.number(value),
    };
  };
  const current = active === null ? null : reading(active);

  return (
    <div
      ref={measure}
      role="application"
      aria-label={t(isWeekly ? "perWeek" : "perDay", { name: label })}
      tabIndex={0}
      className="relative mt-3.5 touch-pan-y rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
      style={{ height: HEIGHT }}
      onPointerMove={followPointer}
      onPointerDown={followPointer}
      onPointerLeave={(event) => event.pointerType !== "touch" && setInspected(null)}
      onBlur={() => setInspected(null)}
      onKeyDown={step}
    >
      {width > 0 && (
        <svg width={width} height={HEIGHT} aria-hidden="true" className="block text-xs tabular-nums">
          <pattern id={hatchId} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="var(--panel)" />
            <rect width="2" height="8" fill="var(--line)" />
          </pattern>
          {active !== null && <rect x={LEFT + active * slot} y={TOP} width={slot} height={BOTTOM - TOP} fill="var(--ink)" opacity="0.07" />}
          {[0, max / 2, max].map((value) => (
            <g key={value}>
              <line x1={LEFT} x2={width} y1={y(value)} y2={y(value)} stroke={value ? "var(--chart-grid)" : "var(--line)"} />
              <text x={LEFT - 7} y={y(value) + 4} textAnchor="end" className="fill-ink-muted">
                {format.number(value, { notation: "compact" })}
              </text>
            </g>
          ))}
          {firstTracked > 0 && (
            <>
              <rect x={LEFT} y={TOP} width={untracked} height={BOTTOM - TOP} fill={`url(#${hatchId})`} />
              <text
                x={untracked > 170 ? LEFT + untracked - 8 : LEFT + untracked}
                y={TOP + 14}
                textAnchor={untracked > 170 ? "end" : "start"}
                className="fill-ink-muted font-semibold"
                stroke="var(--tile)"
                strokeWidth="4"
                paintOrder="stroke"
              >
                {t("trackedSince", { date: date(buckets[firstTracked].from) })}
              </text>
            </>
          )}
          {buckets.map((bucket, index) => {
            if (!bucket.value) return null;
            const barTop = Math.min(y(bucket.value), BOTTOM - 1.5);
            return (
              <rect
                key={bucket.from}
                x={center(index) - barWidth / 2}
                y={barTop}
                width={barWidth}
                height={BOTTOM - barTop}
                fill={color}
                opacity={bucket.isPartial ? 0.55 : 1}
              />
            );
          })}
          {buckets.map((bucket, index) => {
            const x = center(index);
            if ((buckets.length - 1 - index) % labelEvery !== 0 || x < LEFT + 18) return null;
            return (
              <text key={bucket.from} x={Math.min(x, width - 22)} y={HEIGHT - 6} textAnchor="middle" className="fill-ink-muted">
                {date(bucket.from)}
              </text>
            );
          })}
        </svg>
      )}
      {active !== null && current && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1 grid gap-0.5 rounded bg-ink px-2.5 py-2 text-[13px] whitespace-nowrap text-canvas"
          style={{
            left: center(active),
            transform: center(active) > width / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
          }}
        >
          <b>{current.period}</b>
          <span>{current.value}</span>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {current && `${current.period}: ${current.value}`}
      </p>
    </div>
  );
}
