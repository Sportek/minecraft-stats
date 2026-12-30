import type { RankingEntry, RankingResponse } from "@/http/rankings";
import type { Language } from "@/types/server";
import { extractVersions } from "@/utils/server-version";

// Same window as the API: an older reading no longer counts as online.
const STALE_AFTER_MS = 30 * 60 * 1000;

/** What a ranking row shows. Keeps the server-rendered payload small. */
export interface ServerRow {
  id: number;
  name: string;
  address: string;
  imageUrl: string;
  type: "java" | "bedrock";
  version: string | null;
  category: string | null;
  languages: Language[];
  players: number | null;
  series: number[];
  monthlyGrowth: number | null;
  weeklyGrowth: number | null;
  votes: number;
  monthlyVotes: number;
  peak: number | null;
  peakAt: string | null;
  createdAt: string;
}

const versionRange = (version: string | null) => {
  const versions = extractVersions(version ?? "");
  if (versions.length === 0) return null;
  return versions.length === 1 ? versions[0] : `${versions[0]} – ${versions.at(-1)}`;
};

export function toServerRow(entry: RankingEntry, now: number): ServerRow {
  const { server, stats, categories, growthStat, monthlyVoteCount } = entry;
  const isFresh = server.lastStatsAt !== null && now - new Date(server.lastStatsAt).getTime() < STALE_AFTER_MS;

  return {
    id: server.id,
    name: server.name,
    address: server.address.toLowerCase(),
    imageUrl: server.imageUrl,
    type: server.type,
    version: versionRange(server.version),
    category: categories[0]?.name ?? null,
    languages: server.languages ?? [],
    players: isFresh ? server.lastPlayerCount : null,
    series: stats
      .map((stat) => [new Date(stat.createdAt).getTime(), stat.playerCount] as const)
      .sort(([a], [b]) => a - b)
      .map(([, players]) => players),
    monthlyGrowth: growthStat?.monthlyGrowth ?? null,
    weeklyGrowth: growthStat?.weeklyGrowth ?? null,
    votes: server.voteCount,
    monthlyVotes: monthlyVoteCount,
    peak: server.peakPlayerCount,
    peakAt: server.peakPlayerAt ? String(server.peakPlayerAt) : null,
    createdAt: String(server.createdAt),
  };
}

export interface RankingPage {
  rows: ServerRow[];
  total: number;
  page: number;
  lastPage: number;
}

export function toRankingPage({ data, meta }: RankingResponse): RankingPage {
  const now = Date.now();

  return {
    rows: data.map((entry) => toServerRow(entry, now)),
    total: meta.total,
    page: meta.currentPage,
    lastPage: meta.lastPage,
  };
}
