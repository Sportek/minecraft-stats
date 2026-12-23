import { apiFetch } from "./client";

export interface VotePlayer {
  username: string;
  uuid: string | null;
  // Chemin relatif de la tête rendue côté serveur (`/images/heads/<uuid>`), ou null.
  headPath: string | null;
}

export interface VoteResult {
  voteCount: number;
  monthlyVoteCount: number;
  nextVoteAt: string | null;
  player: VotePlayer;
}

export interface VoteStatus {
  canVote: boolean;
  nextVoteAt: string | null;
  voteCount: number;
  monthlyVoteCount: number;
}

interface SubmitVoteInput {
  username: string;
  visitorId: string;
  acceptedTerms: boolean;
  turnstileToken?: string | null;
}

/**
 * Soumet un vote anonyme pour un serveur. Lève une `Error` avec le message
 * traduit renvoyé par l'API (pseudo invalide, conditions non acceptées, captcha,
 * cooldown 429…). Le pseudo Minecraft est le seul champ requis de l'utilisateur.
 */
export const submitVote = (serverId: number, input: SubmitVoteInput): Promise<VoteResult> =>
  apiFetch<VoteResult>(`/servers/${serverId}/vote`, {
    method: "POST",
    body: {
      username: input.username,
      visitorId: input.visitorId,
      acceptedTerms: input.acceptedTerms,
      turnstileToken: input.turnstileToken ?? undefined,
    },
  });

/**
 * Indique si le visiteur peut voter maintenant pour ce serveur (cooldown), la
 * date du prochain vote possible et le total de votes. Pilote l'état du bouton.
 */
export const getVoteStatus = (serverId: number, visitorId: string, username?: string): Promise<VoteStatus> => {
  const params = new URLSearchParams({ visitorId });
  if (username && username.trim().length >= 3) params.set("username", username.trim());
  return apiFetch<VoteStatus>(`/servers/${serverId}/vote-status?${params.toString()}`);
};

/* --- Admin : pics de votes et invalidation --- */

export interface AdminVoteDay {
  serverId: number;
  serverName: string;
  day: string;
  votes: number;
  invalidated: number;
  networks: number;
  topNetworkVotes: number;
  average: number;
  isSpike: boolean;
}

export interface AdminVote {
  id: number;
  username: string;
  country: string | null;
  network: string | null;
  createdAt: string;
  invalidatedAt: string | null;
}

export interface VoteSelection {
  serverId: number;
  day: string;
  network?: string;
  voteIds?: number[];
}

export const getVoteDays = (token: string) =>
  apiFetch<AdminVoteDay[]>("/admin/votes", { token });

export const getVotesOfDay = (serverId: number, day: string, token: string) =>
  apiFetch<AdminVote[]>(`/admin/votes/${serverId}/${day}`, { token });

export const moderateVotes = (selection: VoteSelection, invalidated: boolean, token: string) =>
  apiFetch<{ changed: number }>("/admin/votes", {
    method: "PATCH",
    token,
    body: { ...selection, invalidated },
  });

/* --- Propriétaire vérifié : récompenses de vote --- */

interface DeliveryStatus {
  lastSentAt: string | null;
  lastError: string | null;
}

export interface VoteRewardSettings {
  webhook: (DeliveryStatus & { url: string }) | null;
  votifier: (DeliveryStatus & { host: string; port: number }) | null;
}

export interface VoteRewardInput {
  webhookUrl: string | null;
  votifierHost: string | null;
  votifierPort: number | null;
  votifierToken?: string;
  regenerateSecret?: boolean;
}

export const getVoteRewards = (serverId: number, token: string) =>
  apiFetch<VoteRewardSettings>(`/servers/${serverId}/vote-rewards`, { token });

export const updateVoteRewards = (serverId: number, input: VoteRewardInput, token: string) =>
  apiFetch<VoteRewardSettings & { webhookSecret: string | null }>(
    `/servers/${serverId}/vote-rewards`,
    { method: "PUT", token, body: input }
  );

export const testVoteRewards = (serverId: number, token: string) =>
  apiFetch<VoteRewardSettings>(`/servers/${serverId}/vote-rewards/test`, {
    method: "POST",
    token,
  });
