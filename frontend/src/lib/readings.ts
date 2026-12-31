import type { ServerStat } from "@/types/server";

// A failed ping is stored as a row without a player count: it is a hole, not zero players.
export const withReadings = (stats: ServerStat[]) => stats.filter((stat) => stat.playerCount != null);
