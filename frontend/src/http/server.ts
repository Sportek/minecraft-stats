import { withReadings } from "@/lib/readings";
import type { FeaturedCreator } from "@/types/link-page";
import {
  AdminBoostReport,
  AdminOwnershipClaim,
  AdminServerReport,
  BoostStatus,
  Category,
  ClaimStatus,
  DnsInstructions,
  ModerationVerdict,
  MotdInstructions,
  ReportReason,
  Server,
  ServerGrowthStat,
  ServerRanks,
  ServerOwnershipClaim,
  ServerStat,
  ServerType, ServerData } from "@/types/server";
import { localeHeaders } from "@/app/_cheatcode";
import { apiFetch, ApiError, type ApiOptions } from "./client";

export interface ServerPayload {
  name: string;
  address: string;
  port: number;
  type: ServerType;
  categories: string[];
  languages?: string[];
  website?: string;
}

// Note: GET /api/v1/servers is a lightweight endpoint that returns only { server } (no stats/categories).
// For richer data, use /servers/paginate or /servers/:id.

export interface DuplicateServerInfo {
  id: number;
  name: string;
}

/**
 * Levée quand le backend répond 409 lors de la création : le serveur est
 * détecté comme déjà référencé (cf. DuplicateDetectionService côté backend).
 * Porte le serveur existant pour permettre à l'UI d'y renvoyer l'utilisateur —
 * sauf s'il a été masqué par son propriétaire : `existingServer` vaut alors null
 * (le backend ne révèle pas lequel) et `hidden` est vrai.
 */
export class DuplicateServerError extends Error {
  readonly existingServer: DuplicateServerInfo | null;
  readonly hidden: boolean;

  constructor(message: string, existingServer: DuplicateServerInfo | null, hidden = false) {
    super(message);
    this.name = "DuplicateServerError";
    this.existingServer = existingServer;
    this.hidden = hidden;
  }
}

export type ServerPreview =
  | { status: "unreachable" }
  | { status: "tracked"; server: Pick<Server, "id" | "name" | "address" | "imageUrl" | "lastPlayerCount"> | null }
  | { status: "found"; version: string | null; players: number; maxPlayers: number };

export const previewServer = (data: { address: string; port: number; type: ServerType }, token: string) =>
  apiFetch<ServerPreview>("/servers/preview", { method: "POST", token, body: data });

export const addMinecraftServer = async (data: ServerPayload, token: string) => {
  try {
    return await apiFetch<Server>("/servers", { method: "POST", token, body: data });
  } catch (err) {
    // Conflit 409 = doublon : on remonte l'info du serveur existant à l'UI.
    if (err instanceof ApiError && err.status === 409) {
      const body = err.body as
        | { message?: string; existingServer?: DuplicateServerInfo; hidden?: boolean }
        | undefined;
      throw new DuplicateServerError(
        body?.message ?? "This server is already listed.",
        body?.existingServer ?? null,
        body?.hidden === true
      );
    }
    throw err;
  }
};

export const getServers = (next?: { revalidate: number }) => apiFetch<{ server: Server }[]>("/servers", { next });

export interface MyServerItem {
  server: Server;
  categories: Category[];
  growthStat: ServerGrowthStat | null;
}

export const getMyServers = (token: string) =>
  apiFetch<MyServerItem[]>("/servers/mine", { token });

/** With a moderator's token, hidden servers are returned too. */
export const getServerAsModerator = (serverId: number, token: string) =>
  apiFetch<{ server: Server; categories: Category[] }>(`/servers/${serverId}`, { token });

export const getServer = (serverId: number) =>
  apiFetch<ServerData>(`/servers/${serverId}`);

const statsQuery = (fromDate: EpochTimeStamp | undefined, toDate: EpochTimeStamp, interval?: string) => {
  const params = new URLSearchParams({ toDate: String(toDate) });
  if (fromDate !== undefined) params.set("fromDate", String(fromDate));
  if (interval) params.set("interval", interval);
  return params;
};

/**
 * `fromDate` omis = depuis la première donnée connue du serveur (vue « Tout »).
 * Le jeton est facultatif : l'endpoint est public, mais un membre y a droit à plus
 * de points et à un historique plus profond (cf. `GET /entitlements`).
 */
export const getServerStats = (
  serverId: number,
  fromDate: EpochTimeStamp | undefined,
  toDate: EpochTimeStamp,
  interval?: string,
  token?: string | null
) =>
  apiFetch<ServerStat[]>(`/servers/${serverId}/stats?${statsQuery(fromDate, toDate, interval)}`, {
    token: token ?? undefined,
  }).then(withReadings);

export const getGlobalStats = (
  fromDate: EpochTimeStamp | undefined,
  toDate: EpochTimeStamp,
  interval?: string,
  token?: string | null
) =>
  apiFetch<ServerStat[]>(`/global-stats?${statsQuery(fromDate, toDate, interval)}`, { token: token ?? undefined });

// Skips the browser cache: a vote has to move the ranks straight away.
export const getServerRanks = (serverId: number, caching: Pick<ApiOptions, "cache" | "next"> = { cache: "no-cache" }) =>
  apiFetch<ServerRanks>(`/servers/${serverId}/ranks`, caching);

/** URL de téléchargement de l'export — le jeton part en en-tête, pas dans l'URL. */
export const serverStatsExportPath = (
  serverId: number,
  query: { fromDate?: EpochTimeStamp; toDate: EpochTimeStamp; interval?: string; format: "csv" | "json" }
) => {
  const params = new URLSearchParams({ toDate: String(query.toDate), format: query.format });
  if (query.fromDate !== undefined) params.set("fromDate", String(query.fromDate));
  if (query.interval) params.set("interval", query.interval);

  return `/servers/${serverId}/stats/export?${params}`;
};

export const deleteServer = async (serverId: number, token: string) => {
  await apiFetch<void>(`/servers/${serverId}`, { method: "DELETE", token });
  return true;
};

export const editServer = (serverId: number, data: ServerPayload, token: string) =>
  apiFetch<Server>(`/servers/${serverId}`, { method: "PUT", token, body: data });

/**
 * Masque (`hidden: true`) ou rend visible un serveur. Réservé au propriétaire
 * vérifié (ou à un admin) : un propriétaire non vérifié reçoit un 403.
 */
export const setServerVisibility = (serverId: number, hidden: boolean, token: string) =>
  apiFetch<Server>(`/servers/${serverId}/visibility`, { method: "PATCH", token, body: { hidden } });

type ServerImageResponse = { server: Pick<Server, "id" | "name" | "imageUrl" | "hasCustomImage"> };

export const uploadServerImage = (serverId: number, file: File, token: string) => {
  const formData = new FormData();
  formData.append("image", file);
  return apiFetch<ServerImageResponse>(`/servers/${serverId}/image`, {
    method: "POST",
    token,
    body: formData,
    headers: localeHeaders(),
  });
};

export const resetServerImage = (serverId: number, token: string) =>
  apiFetch<ServerImageResponse>(`/servers/${serverId}/image`, {
    method: "DELETE",
    token,
    headers: localeHeaders(),
  });

/* -------------------------------------------------------------------------- */
/*  Réclamation de propriété d'un serveur                                      */
/* -------------------------------------------------------------------------- */

/** État de propriété du serveur pour l'utilisateur courant + sa demande éventuelle. */
export const getClaimStatus = (serverId: number, token: string) =>
  apiFetch<ClaimStatus>(`/servers/${serverId}/claim`, { token });

/** Démarre (ou réutilise) une vérification MOTD et renvoie la chaîne à insérer dans la MOTD. */
export const startMotdClaim = (serverId: number, token: string) =>
  apiFetch<{ claim: ServerOwnershipClaim; motd: MotdInstructions }>(
    `/servers/${serverId}/claim/motd`,
    { method: "POST", token }
  );

/** Déclenche la vérification MOTD : ping le serveur et transfère la propriété si le jeton y est. */
export const verifyMotdClaim = (serverId: number, token: string) =>
  apiFetch<{ verified: boolean; server: Server }>(`/servers/${serverId}/claim/motd/verify`, {
    method: "POST",
    token,
  });

/** Démarre (ou réutilise) une vérification DNS et renvoie l'enregistrement TXT à publier. */
export const startDnsClaim = (serverId: number, token: string) =>
  apiFetch<{ claim: ServerOwnershipClaim; dns: DnsInstructions }>(
    `/servers/${serverId}/claim/dns`,
    { method: "POST", token }
  );

/** Déclenche la vérification DNS : transfère la propriété si le TXT est trouvé. */
export const verifyDnsClaim = (serverId: number, token: string) =>
  apiFetch<{ verified: boolean; server: Server }>(`/servers/${serverId}/claim/dns/verify`, {
    method: "POST",
    token,
  });

/** Soumet une demande manuelle (preuve + lien) pour revue admin. */
export const submitManualClaim = (
  serverId: number,
  data: { evidence: string; evidenceUrl?: string; discordFriendConfirmed: boolean },
  token: string
) =>
  apiFetch<{ claim: ServerOwnershipClaim; message: string }>(
    `/servers/${serverId}/claim/manual`,
    { method: "POST", token, body: data }
  );

/* --- Admin : file de revue des demandes manuelles --- */

export const getPendingOwnershipClaims = (token: string) =>
  apiFetch<AdminOwnershipClaim[]>("/admin/ownership-claims", { token });

export const approveOwnershipClaim = (claimId: number, token: string, note?: string) =>
  apiFetch<{ message: string; server: Server }>(`/admin/ownership-claims/${claimId}/approve`, {
    method: "POST",
    token,
    body: { note },
  });

export const rejectOwnershipClaim = (claimId: number, token: string, note?: string) =>
  apiFetch<{ message: string }>(`/admin/ownership-claims/${claimId}/reject`, {
    method: "POST",
    token,
    body: { note },
  });

/* --- Admin : file de revue des connectés suspects --- */

export const getBoostReports = (token: string) =>
  apiFetch<AdminBoostReport[]>("/admin/boost-reports", { token });

export const reviewBoostReport = (
  serverId: number,
  verdict: BoostStatus,
  token: string,
  note?: string
) =>
  apiFetch<{ message: string; server: Server }>(`/admin/boost-reports/${serverId}/review`, {
    method: "POST",
    token,
    body: { verdict, note },
  });


export const getPendingServers = (token: string) =>
  apiFetch<Server[]>("/admin/servers/pending", { token });

export const searchServersForModeration = (search: string, token: string) =>
  apiFetch<Server[]>(`/admin/servers/search?search=${encodeURIComponent(search)}`, { token });

export const reviewServerModeration = (
  serverId: number,
  verdict: ModerationVerdict,
  token: string,
  note?: string
) =>
  apiFetch<{ message: string; server: Server }>(`/admin/servers/${serverId}/review`, {
    method: "POST",
    token,
    body: { verdict, note },
  });

export const reportServer = (serverId: number, reason: ReportReason, token: string, details?: string) =>
  apiFetch<{ message: string }>(`/servers/${serverId}/report`, {
    method: "POST",
    token,
    body: { reason, details },
  });

export const getServerReports = (token: string) =>
  apiFetch<AdminServerReport[]>("/admin/servers/reports", { token });

export const resolveServerReport = (reportId: number, token: string) =>
  apiFetch<{ message: string }>(`/admin/servers/reports/${reportId}/resolve`, {
    method: "POST",
    token,
  });

export interface WebsiteStats {
  totalRecords: number;
  totalServers: number;
  playersOnline: number;
  totalVotes: number;
  categoryCounts: Record<string, number>;
  topCreator: FeaturedCreator | null;
}

export const getWebsiteStats = () => apiFetch<WebsiteStats>("/website-stats", { next: { revalidate: 300 } });
