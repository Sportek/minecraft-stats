import type { ServerSummary } from './api.js'

const MAX_CHOICES = 25

export function searchServers(servers: ServerSummary[], query: string) {
  const needle = query.trim().toLowerCase()
  const startsWith = (server: ServerSummary) => server.name.toLowerCase().startsWith(needle)

  return servers
    .filter((server) => `${server.name} ${server.address}`.toLowerCase().includes(needle))
    .sort((a, b) => Number(startsWith(b)) - Number(startsWith(a)) || a.name.localeCompare(b.name))
    .slice(0, MAX_CHOICES)
}

/** Accepts an autocomplete value (the server id) or free text typed without picking a choice. */
export function resolveServerId(servers: ServerSummary[], input: string) {
  const byId = servers.find((server) => String(server.id) === input)
  if (byId) return byId.id

  const needle = input.trim().toLowerCase()
  const exact = servers.find(
    (server) => server.name.toLowerCase() === needle || server.address.toLowerCase() === needle
  )
  return exact?.id ?? null
}
