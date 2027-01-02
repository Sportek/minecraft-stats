import { DAY } from "@/components/stats/period";
import type { DateTimeFormatOptions } from "next-intl";

export interface ChartPoint {
  time: number;
  value: number;
  peak: number;
}

const HOUR = 3_600_000;

export function niceScale(max: number) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(max, 4) / 4));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((size) => max / size <= 4.4) ?? magnitude * 10;
  return { step, max: Math.max(step, Math.ceil(max / step) * step) };
}

export function summarize(points: ChartPoint[]) {
  let total = 0;
  let peak = points[0];
  for (const point of points) {
    total += point.value;
    if (point.peak > peak.peak) peak = point;
  }
  return { average: total / points.length, peak };
}

/** Index of the point closest to `time`, in a list sorted by time. */
export function nearestIndex(points: ChartPoint[], time: number) {
  let low = 0;
  let high = points.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (points[middle].time < time) low = middle + 1;
    else high = middle;
  }
  if (low > 0 && time - points[low - 1].time <= points[low].time - time) return low - 1;
  return low;
}

export function pointAt(points: ChartPoint[], time: number, tolerance: number) {
  const point = points[nearestIndex(points, time)];
  return point && Math.abs(point.time - time) <= tolerance ? point : undefined;
}

/** A hole longer than a few buckets means no data: the line must not bridge it. */
export function splitAtGaps(points: ChartPoint[], bucketMs: number) {
  const segments: ChartPoint[][] = [];
  let previous: ChartPoint | undefined;
  for (const point of points) {
    if (!previous || point.time - previous.time > bucketMs * 2.5) segments.push([]);
    segments[segments.length - 1].push(point);
    previous = point;
  }
  return segments;
}

export type TickUnit = "hour" | "day" | "month";

export const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** Calendar-aligned axis marks, in the reader's time zone. */
export function timeTicks(from: number, to: number, width: number) {
  const days = (to - from) / DAY;
  const capacity = Math.max(2, Math.floor(width / (width < 500 ? 62 : 82)));
  const ticks: { time: number; unit: TickUnit }[] = [];

  if (days <= 3) {
    const every = [1, 2, 3, 6, 12, 24].find((hours) => (days * 24) / hours <= capacity) ?? 24;
    const cursor = new Date(startOfDay(from));
    for (; cursor.getTime() <= to; cursor.setHours(cursor.getHours() + every)) {
      if (cursor.getTime() >= from) ticks.push({ time: cursor.getTime(), unit: cursor.getHours() ? "hour" : "day" });
    }
    return ticks;
  }

  if (days <= 100) {
    const every = [1, 2, 3, 7, 14, 28].find((count) => days / count <= capacity) ?? 28;
    const cursor = new Date(startOfDay(from));
    if (cursor.getTime() < from) cursor.setDate(cursor.getDate() + 1);
    for (; cursor.getTime() <= to; cursor.setDate(cursor.getDate() + every)) {
      ticks.push({ time: cursor.getTime(), unit: "day" });
    }
    return ticks;
  }

  const months = days / 30.4;
  const every = [1, 2, 3, 4, 6, 12].find((count) => months / count <= capacity) ?? 24;
  const cursor = new Date(startOfDay(from));
  cursor.setMonth(cursor.getMonth() + 1, 1);
  for (; cursor.getTime() <= to; cursor.setMonth(cursor.getMonth() + every)) {
    ticks.push({ time: cursor.getTime(), unit: "month" });
  }
  return ticks;
}

export const tickFormat = (unit: TickUnit): DateTimeFormatOptions => {
  if (unit === "hour") return { hour: "numeric" };
  if (unit === "month") return { month: "short" };
  return { day: "numeric", month: "short" };
};

export const bucketDateFormat = (bucketMs: number, withYear: boolean): DateTimeFormatOptions => {
  const year = withYear ? "numeric" : undefined;
  // Daily and weekly buckets start at midnight UTC: read elsewhere, they would show the day before.
  if (bucketMs >= DAY) return { weekday: "long", day: "numeric", month: "long", year, timeZone: "UTC" };
  return { weekday: "short", day: "numeric", month: "short", year, hour: "numeric", minute: bucketMs < HOUR * 6 ? "2-digit" : undefined };
};
