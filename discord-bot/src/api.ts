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

export interface ServerDetails {
  server: Server
  growthStat: { weeklyGrowth: number | null; monthlyGrowth: number | null } | null
}

export interface RankedServer {
  server: Server
  growthStat: ServerDetails['growthStat']
  monthlyVoteCount: number
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API responded ${status}`)
  }

  get isGone() {
    return this.status === 404 || this.status === 410
  }
}

const LIST_TTL_MS = 5 * 60_000
const DETAILS_TTL_MS = 60_000
const TIMEOUT_MS = 10_000

export class StatsApi {
  // The public API is rate limited per IP, and the bot has a single one.
  private readonly cache = new Map<string, { expiresAt: number; value: Promise<unknown> }>()

  constructor(
    private readonly baseUrl: string,
    private readonly fetcher: typeof fetch = fetch
  ) {}

  async listServers(): Promise<ServerSummary[]> {
    const rows = await this.get<{ server: ServerSummary }[]>('/servers', LIST_TTL_MS)
    return rows.map((row) => row.server)
  }

  getServer(id: number) {
    return this.get<ServerDetails>(`/servers/${id}`, DETAILS_TTL_MS)
  }

  async getMonthlyVotes(id: number) {
    const status = await this.get<{ monthlyVoteCount: number }>(
      `/servers/${id}/vote-status`,
      DETAILS_TTL_MS
    )
    return status.monthlyVoteCount
  }

  async getTop(sort: TopSort, type: ServerType | null) {
    const query = new URLSearchParams({ sort, limit: '10', ...(type && { type }) })
    const page = await this.get<{ data: RankedServer[] }>(
      `/servers/paginate?${query}`,
      DETAILS_TTL_MS
    )
    return page.data
  }

  private get<T>(path: string, ttlMs: number): Promise<T> {
    const cached = this.cache.get(path)
    if (cached && cached.expiresAt > Date.now()) return cached.value as Promise<T>

    const value = this.request<T>(path)
    this.cache.set(path, { expiresAt: Date.now() + ttlMs, value })
    value.catch(() => this.cache.delete(path))
    return value
  }

  private async request<T>(path: string): Promise<T> {
    const response = await this.fetcher(`${this.baseUrl}${path}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) throw new ApiError(response.status)
    return (await response.json()) as T
  }
}
