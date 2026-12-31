import type { ServerStat } from "@/types/server";
import { describe, expect, it } from "vitest";
import { withReadings } from "./readings";

const stat = (playerCount: number | null) => ({ playerCount }) as ServerStat;

describe("withReadings", () => {
  it("drops failed pings and keeps real zeros", () => {
    expect(withReadings([stat(null), stat(0), stat(3)]).map((row) => row.playerCount)).toEqual([0, 3]);
  });
});
