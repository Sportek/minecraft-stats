import type { ServerStat } from "@/types/server";

export interface WeekCell {
  /** 0 is Monday. */
  day: number;
  hour: number;
  value: number | null;
}

/** Average players per weekday and slot of `hours` hours, in the reader's time zone. */
export function buildWeek(stats: ServerStat[], hours: number): WeekCell[][] {
  const columns = 24 / hours;
  const totals = new Array<number>(7 * columns).fill(0);
  const counts = new Array<number>(7 * columns).fill(0);
  for (const stat of stats) {
    const date = new Date(stat.createdAt);
    const index = ((date.getDay() + 6) % 7) * columns + Math.floor(date.getHours() / hours);
    totals[index] += stat.playerCount;
    counts[index] += 1;
  }

  return Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: columns }, (_, column) => {
      const index = day * columns + column;
      return { day, hour: column * hours, value: counts[index] ? totals[index] / counts[index] : null };
    })
  );
}

export function summarizeWeek(week: WeekCell[][]) {
  const filled = week.flat().filter((cell): cell is WeekCell & { value: number } => cell.value !== null);
  const ranked = [...filled].sort((a, b) => b.value - a.value);
  // A week without a single player has no best moment to point at.
  if (ranked.length === 0 || ranked[0].value === 0) return null;
  return {
    best: ranked[0],
    lowest: ranked[ranked.length - 1].value,
    average: filled.reduce((total, cell) => total + cell.value, 0) / filled.length,
    rankOf: (value: number) => ranked.findIndex((cell) => cell.value <= value) + 1,
    total: ranked.length,
  };
}

/** Average players per slot of `hours` hours of the day, in the reader's time zone. */
export function buildDay(stats: ServerStat[], hours: number): (number | null)[] {
  const totals = new Array<number>(24 / hours).fill(0);
  const counts = new Array<number>(24 / hours).fill(0);
  for (const stat of stats) {
    const slot = Math.floor(new Date(stat.createdAt).getHours() / hours);
    totals[slot] += stat.playerCount;
    counts[slot] += 1;
  }
  return totals.map((total, slot) => (counts[slot] ? total / counts[slot] : null));
}

/** Shade from 0 (quiet) to `levels - 1` (full), between the week's own extremes. */
export function shadeOf(value: number, lowest: number, highest: number, levels: number) {
  if (highest <= lowest) return levels - 1;
  return Math.min(levels - 1, Math.floor(((value - lowest) / (highest - lowest)) * levels));
}
