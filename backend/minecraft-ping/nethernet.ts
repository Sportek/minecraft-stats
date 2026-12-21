import vine from '@vinejs/vine'

const serverInfoSchema = vine.compile(
  vine.object({
    name: vine.string(),
    version: vine.string(),
    players: vine.number().min(0),
    maxPlayers: vine.number().min(0),
  })
)

export type NetherNetServerInfo = Awaited<ReturnType<typeof serverInfoSchema.validate>>

// Depuis Bedrock 26.60, un serveur peut n'exposer que NetherNet et ignorer le ping
// RakNet : les infos de la liste des serveurs passent par GET /v1/join, en HTTPS
// ou en HTTP clair selon le serveur.
// https://mojang.github.io/bedrock-protocol-docs/guides/nether-net-onboarding-guide/
export function pingNetherNet(
  host: string,
  port: number,
  timeout: number
): Promise<NetherNetServerInfo> {
  return Promise.any([
    fetchServerInfo(`https://${host}:${port}/v1/join`, timeout),
    fetchServerInfo(`http://${host}:${port}/v1/join`, timeout),
  ]).catch((error: AggregateError) => {
    throw error.errors[0]
  })
}

async function fetchServerInfo(url: string, timeout: number): Promise<NetherNetServerInfo> {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(timeout),
  })
  if (!res.ok) throw new Error(`NetherNet: /v1/join responded ${res.status}`)
  return serverInfoSchema.validate(await res.json())
}
