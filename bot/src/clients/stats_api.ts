import type {
  Account,
  RankedServer,
  ServerDetails,
  ServerSummary,
  ServerType,
  TopSort,
} from '../models/server.js'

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
    private readonly fetcher: typeof fetch = fetch,
    private readonly token: string | null = null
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

  async getAccount(discordId: string) {
    if (!this.token) return null
    try {
      return await this.request<Account>(`/bot/accounts/${discordId}`, {
        authorization: `Bearer ${this.token}`,
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  }

  private async request<T>(path: string, headers?: Record<string, string>): Promise<T> {
    const response = await this.fetcher(`${this.baseUrl}${path}`, {
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) throw new ApiError(response.status)
    return (await response.json()) as T
  }
}
