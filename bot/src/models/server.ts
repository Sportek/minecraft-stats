export type ServerType = 'java' | 'bedrock'
export type TopSort = 'players' | 'trending' | 'peak' | 'newest' | 'votes'

export interface ServerSummary {
  id: number
  name: string
  address: string
  port: number
  type: ServerType
}

export interface Server extends ServerSummary {
  imageUrl: string | null
  version: string | null
  lastPlayerCount: number | null
  lastMaxCount: number | null
  lastStatsAt: string | null
  peakPlayerCount: number | null
  voteCount: number
}

export interface Voter {
  username: string
  votes: number
}

export interface NamedOption {
  id: number
  name: string
}

export interface SearchFilters {
  query?: string
  version?: string
  categoryId?: number
  languageId?: number
  type?: ServerType
}

export interface Account {
  username: string
  servers: { id: number; name: string; verified: boolean }[]
  monthlyVotes: number
}

export interface ServerDetails {
  server: Server
  growthStat: { weeklyGrowth: number | null; monthlyGrowth: number | null } | null
}

export interface ServerOverview extends ServerDetails {
  monthlyVotes: number
}

export interface RankedServer {
  server: Server
  growthStat: ServerDetails['growthStat']
  monthlyVoteCount: number
}

const STALE_AFTER_MS = 30 * 60_000
const DEFAULT_PORTS: Record<ServerType, number> = { java: 25565, bedrock: 19132 }

export function isOnline(lastStatsAt: string | null, now = Date.now()) {
  return lastStatsAt !== null && now - new Date(lastStatsAt).getTime() < STALE_AFTER_MS
}

export const connectionAddress = (server: ServerSummary) =>
  server.port === DEFAULT_PORTS[server.type] ? server.address : `${server.address}:${server.port}`
