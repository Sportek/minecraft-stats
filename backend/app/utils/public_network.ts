import ipaddr from 'ipaddr.js'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

export function isPublicAddress(ip: string): boolean {
  return ipaddr.isValid(ip) && ipaddr.process(ip).range() === 'unicast'
}

/**
 * Résout `host` et refuse tout ce qui n'est pas une adresse publique. L'appelant doit
 * se connecter à l'adresse renvoyée, jamais re-résoudre le nom (DNS rebinding).
 */
export async function resolvePublicAddress(host: string): Promise<string | null> {
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true })
  if (!addresses.every(({ address }) => isPublicAddress(address))) return null
  return addresses[0]?.address ?? null
}
