import { describe, expect, it } from "vitest";
import {
  Allowance,
  autoResolution,
  bucketCount,
  clampPeriod,
  earliestSelectable,
  effectiveResolution,
  Period,
  presetAvailability,
  PresetId,
  resolutionAvailability,
  historyStart,
  movePeriod,
  periodBounds,
  rangePeriod,
  toStatsQuery,
} from "./period";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const preset = (id: PresetId): Period => ({ kind: "preset", preset: id, resolution: "auto" });
const custom = (from: number, to: number): Period => ({ kind: "custom", from, to, resolution: "auto" });

/** Les paliers du backend, tels que le client les reçoit de `GET /entitlements`. */
const GUEST: Allowance = {
  limits: { maxStatBuckets: 1500, maxHistoryDays: 365 },
  upgrade: { maxStatBuckets: 6000, maxHistoryDays: null },
};
const MEMBER: Allowance = {
  limits: { maxStatBuckets: 6000, maxHistoryDays: null },
  upgrade: null,
};

describe("autoResolution", () => {
  it("picks the finest step that stays readable on the range", () => {
    expect(autoResolution(DAY)).toBe("30 minutes");
    expect(autoResolution(7 * DAY)).toBe("1 hour");
    expect(autoResolution(30 * DAY)).toBe("6 hours");
    expect(autoResolution(180 * DAY)).toBe("1 day");
    expect(autoResolution(730 * DAY)).toBe("1 week");
  });

  it("falls back to the widest step when the range is unbounded", () => {
    expect(autoResolution(null)).toBe("1 week");
  });

  it("never auto-selects a sub-hour step past a couple of days, which would hit the raw table", () => {
    expect(autoResolution(3 * DAY)).not.toBe("30 minutes");
  });
});

describe("effectiveResolution", () => {
  it("derives the step from the range in auto mode", () => {
    expect(effectiveResolution(preset("7d"))).toBe("1 hour");
  });

  it("honours an explicit override", () => {
    expect(effectiveResolution({ ...preset("7d"), resolution: "1 day" })).toBe("1 day");
  });
});

describe("bucketCount", () => {
  it("counts the points a range/step pair produces", () => {
    expect(bucketCount(preset("24h"), "30 minutes")).toBe(48);
    expect(bucketCount(preset("7d"), "1 hour")).toBe(168);
    expect(bucketCount(preset("30d"), "6 hours")).toBe(120);
  });

  it("returns null for the open-ended range, whose lower bound only the backend knows", () => {
    expect(bucketCount(preset("all"), "1 week")).toBeNull();
  });
});

describe("resolutionAvailability", () => {
  it("rejects a step no tier could serve", () => {
    const availability = resolutionAvailability(preset("2y"), "30 minutes", GUEST);
    expect(availability).toEqual({ available: false, reason: "tooManyPoints" });
    expect(bucketCount(preset("2y"), "30 minutes")!).toBeGreaterThan(GUEST.upgrade!.maxStatBuckets);
  });

  it("flags a step an account would unlock rather than calling it impossible", () => {
    // 3 mois au pas horaire : au-delà des 1 500 points invités, dans les 6 000 membres.
    expect(resolutionAvailability(preset("3mo"), "1 hour", GUEST)).toEqual({
      available: false,
      reason: "needsAccount",
    });
    expect(resolutionAvailability(preset("3mo"), "1 hour", MEMBER)).toEqual({ available: true });
  });

  it("rejects a step too wide to draw a curve", () => {
    expect(resolutionAvailability(preset("7d"), "1 week", GUEST)).toEqual({
      available: false,
      reason: "rangeTooShort",
    });
  });

  it("keeps only day-or-wider steps for the open-ended range", () => {
    expect(resolutionAvailability(preset("all"), "6 hours", MEMBER).available).toBe(false);
    expect(resolutionAvailability(preset("all"), "1 day", MEMBER).available).toBe(true);
    expect(resolutionAvailability(preset("all"), "1 week", MEMBER).available).toBe(true);
  });

  it("accepts what the presets select by default, at every tier", () => {
    for (const id of ["24h", "7d", "30d", "3mo", "6mo", "1y", "2y", "all"] as const) {
      const period = preset(id);
      for (const allowance of [GUEST, MEMBER]) {
        expect(resolutionAvailability(period, effectiveResolution(period), allowance)).toEqual({
          available: true,
        });
      }
    }
  });
});

describe("presetAvailability", () => {
  it("opens every preset to a tier without a history cap", () => {
    for (const id of ["24h", "7d", "30d", "3mo", "6mo", "1y", "2y", "all"] as const) {
      expect(presetAvailability(id, MEMBER)).toEqual({ available: true });
    }
  });

  it("stops a guest at its history depth, and says an account lifts it", () => {
    expect(presetAvailability("1y", GUEST)).toEqual({ available: true });
    expect(presetAvailability("2y", GUEST)).toEqual({ available: false, reason: "needsAccount" });
    // « Tout » remonte à une profondeur inconnue du client : capé = pas proposé.
    expect(presetAvailability("all", GUEST)).toEqual({ available: false, reason: "needsAccount" });
  });
});

describe("clampPeriod", () => {
  it("leaves an allowed period untouched, reference included", () => {
    const period = preset("30d");
    expect(clampPeriod(period, GUEST)).toBe(period);
  });

  it("falls back to the longest preset the tier allows", () => {
    expect(clampPeriod(preset("all"), GUEST)).toMatchObject({ preset: "1y" });
  });

  it("drops an explicit resolution the tier no longer serves", () => {
    const period: Period = { kind: "preset", preset: "3mo", resolution: "1 hour" };
    expect(clampPeriod(period, GUEST)).toMatchObject({ preset: "3mo", resolution: "auto" });
    expect(clampPeriod(period, MEMBER)).toBe(period);
  });
});

describe("earliestSelectable", () => {
  const now = 1_700_000_000_000;

  it("bounds a custom range to the tier's history depth", () => {
    expect(earliestSelectable(GUEST, now)).toBe(now - 365 * DAY);
  });

  it("leaves it open when the tier has no cap", () => {
    expect(earliestSelectable(MEMBER, now)).toBeNull();
  });
});

describe("toStatsQuery", () => {
  const now = 1_700_000_000_000;

  it("anchors a preset to now", () => {
    expect(toStatsQuery(preset("7d"), now)).toEqual({
      fromDate: now - 7 * DAY,
      toDate: now,
      interval: "1 hour",
    });
  });

  it("omits fromDate for the open-ended range so the backend resolves the first known day", () => {
    const query = toStatsQuery(preset("all"), now);
    expect(query.fromDate).toBeUndefined();
    expect(query).toEqual({ toDate: now, interval: "1 week" });
  });

  it("passes custom bounds through untouched", () => {
    const from = now - 45 * DAY;
    expect(toStatsQuery(custom(from, now), now)).toEqual({
      fromDate: from,
      toDate: now,
      interval: "6 hours",
    });
  });
});

describe("periodBounds", () => {
  const now = 1_700_000_000_000;
  const earliest = now - 100 * DAY;

  it("turns presets and custom ranges into dates", () => {
    expect(periodBounds(preset("7d"), now, earliest)).toEqual({ from: now - 7 * DAY, to: now });
    expect(periodBounds(preset("all"), now, earliest)).toEqual({ from: earliest, to: now });
    expect(periodBounds(custom(5, 9), now, earliest)).toEqual({ from: 5, to: 9 });
  });
});

describe("historyStart", () => {
  const now = 1_700_000_000_000;

  it("stops at the first reading or at what the tier allows, whichever is closer", () => {
    expect(historyStart(GUEST, now, now - 30 * DAY)).toBe(now - 30 * DAY);
    expect(historyStart(GUEST, now, now - 5000 * DAY)).toBe(now - GUEST.limits.maxHistoryDays! * DAY);
  });
});

describe("rangePeriod", () => {
  const now = 1_700_000_000_000;
  const earliest = now - 100 * DAY;

  it("keeps the range inside the history and at least a day long", () => {
    expect(rangePeriod(now - 500 * DAY, now + DAY, earliest, now, "auto")).toEqual(custom(earliest, now));
    expect(rangePeriod(now - 10 * DAY, now - 10 * DAY, earliest, now, "auto")).toEqual(
      custom(now - 11 * DAY, now - 10 * DAY)
    );
  });
});

describe("movePeriod", () => {
  const now = 1_700_000_000_000;
  const earliest = now - 100 * DAY;

  it("steps back by a whole span, presets included", () => {
    expect(movePeriod(preset("30d"), -1, now, earliest)).toEqual(custom(now - 60 * DAY, now - 30 * DAY));
  });

  it("never runs past now or before the history", () => {
    expect(movePeriod(custom(now - 30 * DAY, now), 1, now, earliest)).toEqual(custom(now - 30 * DAY, now));
    expect(movePeriod(custom(now - 90 * DAY, now - 60 * DAY), -1, now, earliest)).toEqual(
      custom(earliest, now - 70 * DAY)
    );
  });
});
