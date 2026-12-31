import { getBaseUrl } from "@/app/_cheatcode";
import type { ServerEventSource, ServerEventStats, ServerEventType } from "@/types/server-event";
import { apiFetch } from "./client";

const SOURCE_PATHS = [
  ["server", /^\/servers\//],
  ["rankings", /^\/rankings/],
  ["compare", /^\/compare/],
  ["creator", /^\/(@|%40|link-page\/)/],
  ["home", /^\/?$/],
] as const;

function currentSource(): ServerEventSource {
  const path = window.location.pathname.replace(/^\/(fr|en|es)(?=\/|$)/, "");
  return SOURCE_PATHS.find(([, pattern]) => pattern.test(path))?.[0] ?? "other";
}

/** Best effort: a failed count never gets in the visitor's way. */
export function recordServerEvent(serverId: number, type: ServerEventType) {
  // Form-encoded without credentials: no CORS preflight, so the request survives the navigation.
  fetch(`${getBaseUrl()}/servers/${serverId}/events`, {
    method: "POST",
    body: new URLSearchParams({ type, source: currentSource() }),
    credentials: "omit",
    keepalive: true,
  }).catch(() => {});
}

/** `days` of 0 means since the server started being tracked. */
export const getServerEventStats = (serverId: number, days: number, token: string) =>
  apiFetch<ServerEventStats>(`/servers/${serverId}/events?days=${days}`, { token });
