import { describe, expect, it } from "vitest";
import { ChartPoint, nearestIndex, niceScale, pointAt, splitAtGaps, summarize, timeTicks } from "./math";

const point = (time: number, value: number, peak = value): ChartPoint => ({ time, value, peak });
const series = [point(0, 10, 12), point(100, 30, 45), point(200, 20, 22)];

describe("niceScale", () => {
  it("rounds the top of the axis up to a readable step", () => {
    expect(niceScale(38_194)).toEqual({ step: 10_000, max: 40_000 });
    expect(niceScale(33)).toEqual({ step: 10, max: 40 });
  });

  it("keeps a usable axis when nobody is online", () => {
    expect(niceScale(0)).toEqual({ step: 1, max: 1 });
  });
});

describe("summarize", () => {
  it("averages the plotted values and finds the highest peak", () => {
    expect(summarize(series)).toEqual({ average: 20, peak: series[1] });
  });
});

describe("nearestIndex", () => {
  it("picks the closest point, inside and outside the range", () => {
    expect(nearestIndex(series, -50)).toBe(0);
    expect(nearestIndex(series, 60)).toBe(1);
    expect(nearestIndex(series, 40)).toBe(0);
    expect(nearestIndex(series, 900)).toBe(2);
  });

  it("returns nothing beyond the tolerance", () => {
    expect(pointAt(series, 130, 20)).toBeUndefined();
    expect(pointAt(series, 110, 20)).toBe(series[1]);
    expect(pointAt([], 110, 20)).toBeUndefined();
  });
});

describe("splitAtGaps", () => {
  it("breaks the line where data is missing", () => {
    const holed = [point(0, 1), point(10, 1), point(80, 1), point(90, 1)];
    expect(splitAtGaps(holed, 10).map((segment) => segment.length)).toEqual([2, 2]);
    expect(splitAtGaps([], 10)).toEqual([]);
  });
});

describe("timeTicks", () => {
  const from = new Date(2026, 0, 1).getTime();

  it("uses hours over a day, days over a month and months over a year", () => {
    const day = 86_400_000;
    expect(timeTicks(from, from + day, 800).map((tick) => tick.unit)).toContain("hour");
    expect(timeTicks(from, from + 30 * day, 800).every((tick) => tick.unit === "day")).toBe(true);
    expect(timeTicks(from, from + 365 * day, 800).every((tick) => tick.unit === "month")).toBe(true);
  });

  it("never crowds a narrow chart", () => {
    expect(timeTicks(from, from + 365 * 86_400_000, 320).length).toBeLessThanOrEqual(6);
  });
});
