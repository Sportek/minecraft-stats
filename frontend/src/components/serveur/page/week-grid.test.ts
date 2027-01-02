import { describe, expect, it } from "vitest";
import type { ServerStat } from "@/types/server";
import { buildDay, buildWeek, shadeOf, summarizeWeek } from "./week-grid";

// 2026-03-02 is a Monday.
const stat = (day: number, hour: number, playerCount: number) =>
  ({ createdAt: new Date(2026, 2, 2 + day, hour), playerCount }) as ServerStat;

describe("buildWeek", () => {
  it("averages each weekday and hour, Monday first", () => {
    const week = buildWeek([stat(0, 10, 10), stat(7, 10, 30), stat(6, 23, 5)], 1);

    expect(week[0][10].value).toBe(20);
    expect(week[6][23].value).toBe(5);
    expect(week[1][0].value).toBeNull();
  });

  it("merges hours into wider slots", () => {
    const week = buildWeek([stat(0, 10, 10), stat(0, 11, 20)], 2);

    expect(week[0]).toHaveLength(12);
    expect(week[0][5]).toEqual({ day: 0, hour: 10, value: 15 });
  });
});

describe("summarizeWeek", () => {
  it("finds the best moment, the average and the rank of a value", () => {
    const summary = summarizeWeek(buildWeek([stat(0, 1, 10), stat(1, 2, 40), stat(2, 3, 10)], 1))!;

    expect(summary.best).toMatchObject({ day: 1, hour: 2, value: 40 });
    expect(summary.average).toBe(20);
    expect(summary.rankOf(40)).toBe(1);
    expect(summary.rankOf(10)).toBe(2);
    expect(summary.total).toBe(3);
  });

  it("says nothing without data", () => {
    expect(summarizeWeek(buildWeek([], 1))).toBeNull();
  });
});

describe("shadeOf", () => {
  it("spreads values between the extremes", () => {
    expect([10, 30, 50].map((value) => shadeOf(value, 10, 50, 5))).toEqual([0, 2, 4]);
    expect(shadeOf(10, 10, 10, 5)).toBe(4);
  });
});

describe("buildDay", () => {
  it("averages the same hours across days", () => {
    const at = (day: number, hour: number, playerCount: number) =>
      ({ createdAt: new Date(2024, 0, day, hour), playerCount }) as unknown as ServerStat;
    const day = buildDay([at(1, 20, 10), at(2, 21, 30)], 2);
    expect(day[10]).toBe(20);
    expect(day[0]).toBeNull();
  });
});

describe("summarizeWeek without players", () => {
  it("has no best moment", () => {
    expect(summarizeWeek(buildWeek([{ createdAt: new Date(2024, 0, 1, 12), playerCount: 0 } as ServerStat], 1))).toBeNull();
  });
});
