export type ServerEventType = "copy" | "website";

export type ServerEventSource = "server" | "rankings" | "home" | "compare" | "creator" | "other";

export type ServerEventTotals = Record<ServerEventType, number>;

export interface ServerEventStats {
  trackedSince: string | null;
  totals: ServerEventTotals;
  previous: ServerEventTotals | null;
  series: (ServerEventTotals & { date: string })[];
  sources: (ServerEventTotals & { source: ServerEventSource })[];
}
