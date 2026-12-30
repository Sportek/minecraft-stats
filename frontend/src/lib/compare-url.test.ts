import { describe, expect, it } from "vitest";
import { comparePath, parseCompareIds, popularPairs } from "./compare-url";

describe("comparison addresses", () => {
  it("builds one address from the servers in order", () => {
    expect(comparePath([{ id: 12, name: "Hypixel" }, { id: 34, name: "Donut SMP" }])).toBe("/compare/12-hypixel-vs-34-donut-smp");
    expect(comparePath([{ id: 7, name: "★★" }])).toBe("/compare/7");
    expect(comparePath([])).toBe("/compare");
  });

  it("reads the ids back, even with vs in a name", () => {
    expect(parseCompareIds("12-hypixel-vs-34-donut-smp")).toEqual([12, 34]);
    expect(parseCompareIds("12-us-vs-them-vs-7")).toEqual([12, 7]);
  });

  it("refuses unknown, repeated or too many servers", () => {
    expect(parseCompareIds("hypixel")).toBeNull();
    expect(parseCompareIds("1-a-vs-1-b")).toBeNull();
    expect(parseCompareIds("1-vs-2-vs-3-vs-4-vs-5-vs-6")).toBeNull();
  });

  it("pairs servers and drops the odd one out", () => {
    expect(popularPairs([1, 2, 3, 4, 5])).toEqual([[1, 2], [3, 4]]);
  });
});
