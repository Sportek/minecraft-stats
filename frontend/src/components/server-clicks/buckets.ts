import type { ServerEventStats, ServerEventType } from "@/types/server-event";

const DAY_MS = 86_400_000;
const MIN_BARS = 7;
const MAX_DAILY_BARS = 90;

export interface Bucket {
  from: number;
  to: number;
  /** Null before the tracking started: unknown is not zero. */
  value: number | null;
  /** A day or week still running, or cut by the start of the tracking. */
  isPartial: boolean;
}

export function toBuckets({ series, trackedSince }: ServerEventStats, type: ServerEventType) {
  const last = Date.parse(series[series.length - 1].date);
  const since = trackedSince ? Date.parse(trackedSince) : last;
  const length = Math.max(MIN_BARS, series.length);
  const counts = new Map(series.map((day) => [Date.parse(day.date), day[type]]));

  const days = Array.from({ length }, (_, index): Bucket => {
    const date = last - (length - 1 - index) * DAY_MS;
    return { from: date, to: date, value: date < since ? null : (counts.get(date) ?? 0), isPartial: date === last };
  });
  const isWeekly = days.length > MAX_DAILY_BARS;
  return { buckets: isWeekly ? byWeek(days) : days, isWeekly };
}

// Weeks end today, so only the oldest one can be shorter.
function byWeek(days: Bucket[]) {
  const weeks: Bucket[] = [];
  for (let end = days.length; end > 0; end -= 7) {
    const week = days.slice(Math.max(0, end - 7), end);
    const value = week.reduce((total, day) => total + (day.value ?? 0), 0);
    const isPartial = week.length < 7 || end === days.length;
    weeks.unshift({ from: week[0].from, to: week[week.length - 1].to, value, isPartial });
  }
  return weeks;
}
