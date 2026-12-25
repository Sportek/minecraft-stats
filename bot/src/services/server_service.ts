import type { StatsApi } from '../clients/stats_api.js'
import type {
  SearchFilters,
  ServerOverview,
  ServerSummary,
  ServerType,
  TopSort,
} from '../models/server.js'

const MAX_MATCHES = 25

export class ServerService {
  constructor(private readonly api: StatsApi) {}

  async search(query: string) {
    const needle = query.trim().toLowerCase()
    const startsWith = (server: ServerSummary) => server.name.toLowerCase().startsWith(needle)

    return (await this.api.listServers())
      .filter((server) => `${server.name} ${server.address}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(startsWith(b)) - Number(startsWith(a)) || a.name.localeCompare(b.name))
      .slice(0, MAX_MATCHES)
  }

  /** Accepts an autocomplete value (the server id) or free text typed without picking a choice. */
  async resolveId(input: string) {
    const servers = await this.api.listServers()
    const byId = servers.find((server) => String(server.id) === input)
    if (byId) return byId.id

    const needle = input.trim().toLowerCase()
    const exact = servers.find(
      (server) => server.name.toLowerCase() === needle || server.address.toLowerCase() === needle
    )
    return exact?.id ?? null
  }

  async find(id: number) {
    return (await this.api.getServer(id)).server
  }

  async overview(id: number): Promise<ServerOverview> {
    const [details, monthlyVotes] = await Promise.all([
      this.api.getServer(id),
      this.api.getMonthlyVotes(id),
    ])
    return { ...details, monthlyVotes }
  }

  lastVote(id: number, username: string) {
    return this.api.getLastVote(id, username)
  }

  topVoters(id: number) {
    return this.api.getTopVoters(id)
  }

  categories() {
    return this.api.getCategories()
  }

  languages() {
    return this.api.getLanguages()
  }

  matching(filters: SearchFilters) {
    return this.api.search(filters)
  }

  account(discordId: string) {
    return this.api.getAccount(discordId)
  }

  ranking(sort: TopSort, type: ServerType | null) {
    return this.api.getTop(sort, type)
  }
}
