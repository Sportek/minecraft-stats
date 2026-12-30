import vine from '@vinejs/vine'
import dns from 'node:dns'
import { BlockList, isIP } from 'node:net'

const PRIVATE_SUBNETS = [
  ['127.0.0.0', 8, 'ipv4'], // loopback
  ['10.0.0.0', 8, 'ipv4'], // RFC1918
  ['192.168.0.0', 16, 'ipv4'], // RFC1918
  ['172.16.0.0', 12, 'ipv4'], // RFC1918
  ['169.254.0.0', 16, 'ipv4'], // link-local / cloud metadata
  ['0.0.0.0', 8, 'ipv4'], // "this" network
  ['100.64.0.0', 10, 'ipv4'], // CGNAT
  ['::', 127, 'ipv6'], // unspecified and loopback
  ['fe80::', 10, 'ipv6'], // link-local
  ['fc00::', 7, 'ipv6'], // unique-local
  ['64:ff9b::', 96, 'ipv6'], // NAT64
] as const

// BlockList also matches the IPv4 rules against IPv4-mapped IPv6 addresses.
const privateAddresses = new BlockList()
for (const [network, prefix, family] of PRIVATE_SUBNETS) {
  privateAddresses.addSubnet(network, prefix, family)
}

/**
 * Indique si `host` est une IP littérale dans une plage privée/loopback/
 * link-local/réservée. Les noms d'hôte (non-littéraux) renvoient `false` —
 * la résolution DNS au moment de la connexion sort du périmètre de ce garde.
 */
function isPrivateOrReservedIp(host: string): boolean {
  const version = isIP(host)
  return version !== 0 && privateAddresses.check(host, version === 6 ? 'ipv6' : 'ipv4')
}

/** The hosts a client would connect to: Java follows the SRV record when there is one. */
async function connectionHosts(host: string, followSrv: boolean): Promise<string[]> {
  if (!followSrv || isIP(host)) return [host]
  const records = await dns.promises.resolveSrv(`_minecraft._tcp.${host}`).catch(() => [])
  return records.length > 0 ? records.map((record) => record.name) : [host]
}

/** Whether every address the client would connect to is on the public internet. */
export async function resolvesToPublicIp(host: string, followSrv: boolean): Promise<boolean> {
  try {
    const hosts = await connectionHosts(host, followSrv)
    const lookups = await Promise.all(
      hosts.map((target) => dns.promises.lookup(target, { all: true }))
    )
    return lookups.flat().every(({ address }) => !isPrivateOrReservedIp(address))
  } catch {
    return false
  }
}

/**
 * Caractères de contrôle, espaces et caractères interdits dans un hôte (WHATWG
 * « forbidden host code points », hors `:` / `[` / `]` réservés aux IPv6).
 * Un NUL fait par exemple tronquer le nom par `dns.resolve*` (CVE-2026-105482) :
 * l'hôte stocké ne serait plus celui réellement interrogé.
 */
// eslint-disable-next-line no-control-regex
const FORBIDDEN_HOST_CHARS = /[\u0000- \u007f-\u009f#%/<>?@\\^|]/

/**
 * Champ "hôte public" : une chaîne qui ne doit pas désigner une IP littérale
 * interne. Bloque le SSRF/scan réseau le plus évident (adresse de serveur
 * pointée sur 127.0.0.1, 169.254.169.254, 10.x, etc.) sans impacter les
 * serveurs Minecraft publics légitimes.
 */
const publicHostRule = vine.createRule((value: unknown, _options: undefined, field) => {
  if (typeof value !== 'string') return
  if (FORBIDDEN_HOST_CHARS.test(value) || (value.includes(':') && isIP(value) !== 6)) {
    field.report('The {{ field }} field must be a valid host name', 'validHost', field)
    return
  }
  if (isPrivateOrReservedIp(value)) {
    field.report(
      'The {{ field }} field must not point to a private or reserved IP address',
      'publicHost',
      field
    )
  }
})

export const publicHostField = () => vine.string().trim().use(publicHostRule())

/**
 * Champ epoch milliseconds. Accepte aussi la chaîne littérale `"now"`, convertie
 * en `Date.now()` avant validation — pratique pour les bornes `toDate` que les
 * clients veulent ancrer à "maintenant" sans re-générer un timestamp à chaque requête.
 */
export const epochMsField = () =>
  vine.number().parse((value) => (value === 'now' ? Date.now() : value))

/**
 * Équivalent de `epochMsField()` pour les endpoints qui lisent `request.input(...)`
 * directement (sans validator Vine). Renvoie `null` si la valeur n'est ni un
 * epoch ms valide ni la chaîne `"now"`.
 */
export function parseEpochMs(value: unknown): number | null {
  if (value === 'now') return Date.now()
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') {
    const n = Number.parseInt(value, 10)
    return Number.isFinite(n) ? n : null
  }
  return null
}
