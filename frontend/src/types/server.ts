import { User } from "./auth";

export interface Language {
  id: number;
  code: string;
  name: string;
  flag: string;
  createdAt: Date;
  updatedAt: Date;
}

export const DEFAULT_PORTS: Record<"java" | "bedrock", number> = { java: 25565, bedrock: 19132 };

export type ServerType = "java" | "bedrock";

export interface Server {
  id: number;
  name: string;
  address: string;
  port: number;
  type: ServerType;
  version: string | null;
  website: string | null;
  imageUrl: string;
  hasCustomImage: boolean;
  // null pour un serveur orphelin (propriétaire ayant supprimé son compte).
  user: User | null;
  createdAt: Date;
  lastOnlineAt: Date | null;
  lastStatsAt: Date | null;
  lastPlayerCount: number | null;
  lastMaxCount: number | null;
  peakPlayerCount: number | null;
  peakPlayerAt: Date | null;
  languages: Language[];
  // Total cumulatif de votes (all-time). Le classement mensuel est calculé côté API.
  voteCount: number;
  // Preuve de propriété : non-null = un propriétaire a été confirmé (DNS ou revue admin).
  ownerVerifiedAt: Date | null;
  ownerVerifiedMethod: OwnershipMethod | null;
  // Verdict admin sur le gonflage des connectés. null = jamais revu.
  boostStatus: BoostStatus | null;
  boostReviewedAt: Date | null;
  // Masqué par son propriétaire vérifié : absent du site public et plus suivi.
  // Visible seulement dans le tableau de bord du propriétaire.
  hiddenAt: Date | null;
  moderationStatus: ModerationStatus;
  moderationReviewedAt: Date | null;
}

/** Verdict d'un admin sur un serveur suspecté de gonfler ses connectés. */
export type BoostStatus = "boosting" | "clean" | "inconclusive";

export type ModerationStatus = "pending" | "approved" | "blocked";

export type ModerationVerdict = "approved" | "blocked";

export type ReportReason = "scam" | "inappropriate_content" | "offline" | "fake_playercount" | "other";

export interface AdminServerReport {
  id: number;
  reason: ReportReason;
  details: string | null;
  createdAt: Date;
  server: Server;
  reporter: { id: number; username: string };
}

/** Niveau de suspicion dérivé du score, avant toute décision humaine. */
export type BoostLevel = "clean" | "watch" | "likely";

/** Contribution d'un signal au score, avec la mesure qui l'a déclenchée. */
export interface BoostSignal {
  key: string;
  points: number;
  detail: string;
}

/** Une ligne de la file de revue admin (GET /admin/boost-reports). */
export interface AdminBoostReport {
  serverId: number;
  score: number;
  level: BoostLevel;
  signals: BoostSignal[];
  /** Multiplicateur détecté (4, 6, 16, 3.7…). null si la suspicion vient d'ailleurs. */
  detectedFactor: number | null;
  estimatedRealPlayers: number | null;
  windowFrom: string;
  windowTo: string;
  samplesCount: number;
  computedAt: string;
  server: Server;
}

export type OwnershipMethod = "motd" | "dns" | "manual";

export type OwnershipClaimStatus = "pending" | "verified" | "rejected" | "expired";

/** Dossier de réclamation de propriété de l'utilisateur courant pour un serveur. */
export interface ServerOwnershipClaim {
  method: OwnershipMethod;
  status: OwnershipClaimStatus;
  evidence: string | null;
  evidenceUrl: string | null;
  discordFriendConfirmed: boolean;
  expiresAt: string | null;
  verifiedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
}

/** Enregistrement DNS à publier pour prouver la propriété. */
export interface DnsInstructions {
  recordType: "TXT";
  recordName: string | null;
  recordValue: string;
  acceptedHosts: string[];
}

/** Chaîne à insérer dans la MOTD du serveur pour prouver la propriété. */
export interface MotdInstructions {
  value: string;
}

/** État de propriété d'un serveur pour l'utilisateur courant (GET /servers/:id/claim). */
export interface ClaimStatus {
  verified: boolean;
  isOwner: boolean;
  methods: { motd: boolean; dns: boolean; manual: boolean };
  claim: ServerOwnershipClaim | null;
}

/** Demande manuelle vue côté admin, serveur + demandeur préchargés. */
export interface AdminOwnershipClaim {
  id: number;
  method: OwnershipMethod;
  status: OwnershipClaimStatus;
  evidence: string | null;
  evidenceUrl: string | null;
  discordFriendConfirmed: boolean;
  createdAt: string;
  server: Server;
  user: { id: number; username: string; email: string; avatarUrl: string | null };
}

/**
 * A server as listed under a user in the admin user-detail view. Same shape as
 * `Server` minus the owner relation (the owner is already the page's subject).
 */
export type AdminUserServer = Omit<Server, "user">;

export interface ServerStat {
  id: number;
  serverId: number;
  /** Moyenne des joueurs sur le bucket. */
  playerCount: number;
  /** Plus haute et plus basse valeur du bucket — égales à `playerCount` pour un point unique. */
  peakPlayerCount: number;
  minPlayerCount: number;
  /** Capacité en slots, pas un nombre de joueurs. */
  maxCount: number;
  createdAt: Date;
}

export interface ServerGrowthStat {
  serverId: number;
  weeklyGrowth: number | null;
  monthlyGrowth: number | null;
  lastWeekAverage: number;
  previousWeekAverage: number;
  lastMonthAverage: number;
  lastUpdated: Date;
}

export interface Category {
  id: number;
  name: string;
  createdAt: Date;
}

export interface ServerRanks {
  players: number;
  peak: number | null;
  votes: { count: number; rank: number | null; next: { name: string; votesToPass: number } | null };
}

export interface ServerData {
  server: Server;
  stats: ServerStat[];
  categories: Category[];
  growthStat: ServerGrowthStat | null;
}
