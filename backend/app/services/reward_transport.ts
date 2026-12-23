import { request } from 'node:https'
import { createHmac } from 'node:crypto'
import { connect, isIP } from 'node:net'

const TIMEOUT_MS = 5000
const MAX_REPLY_BYTES = 1024
const VOTIFIER_MAGIC = 0x73_3a

/** POST HTTPS vers une adresse déjà vérifiée ; les redirections ne sont pas suivies. */
export function postJson(
  url: URL,
  address: string,
  body: string,
  headers: Record<string, string>
): Promise<number> {
  const family = isIP(address)

  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        agent: false,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        lookup: (_host, options, callback) => {
          if (options.all) callback(null, [{ address, family }])
          else callback(null, address, family)
        },
      },
      (response) => {
        resolve(response.statusCode ?? 0)
        response.destroy()
      }
    )
    req.on('error', reject)
    req.end(body)
  })
}

export interface VotifierVote {
  serviceName: string
  username: string
  address: string
  timestamp: number
}

export function votifierPacket(vote: VotifierVote, challenge: string, token: string): Buffer {
  const payload = JSON.stringify({ ...vote, challenge })
  const signature = createHmac('sha256', token).update(payload).digest('base64')
  const message = Buffer.from(JSON.stringify({ payload, signature }))

  const header = Buffer.alloc(4)
  header.writeUInt16BE(VOTIFIER_MAGIC, 0)
  header.writeUInt16BE(message.length, 2)
  return Buffer.concat([header, message])
}

/**
 * Protocole NuVotifier v2 : le serveur annonce `VOTIFIER 2 <challenge>`, on répond par
 * un vote signé avec le jeton, il acquitte avec `{"status":"ok"}`.
 */
export function sendVotifierVote(
  target: { address: string; port: number; token: string },
  vote: VotifierVote
): Promise<'ok' | 'rejected' | 'invalid_greeting'> {
  return new Promise((resolve, reject) => {
    const socket = connect({ host: target.address, port: target.port })
    const timer = setTimeout(() => socket.destroy(new Error('timeout')), TIMEOUT_MS)
    let received = ''
    let greeted = false

    const finish = (result: 'ok' | 'rejected' | 'invalid_greeting') => {
      resolve(result)
      socket.destroy()
    }

    socket.setEncoding('utf8')
    socket.on('data', (chunk: string) => {
      received += chunk
      if (received.length > MAX_REPLY_BYTES)
        return finish(greeted ? 'rejected' : 'invalid_greeting')
      if (!received.includes('\n')) return

      const line = received.slice(0, received.indexOf('\n')).trim()
      received = ''
      if (greeted) return finish(line.includes('"status":"ok"') ? 'ok' : 'rejected')

      const [protocol, version, challenge] = line.split(' ')
      if (protocol !== 'VOTIFIER' || version !== '2' || !challenge) {
        return finish('invalid_greeting')
      }
      greeted = true
      socket.write(votifierPacket(vote, challenge, target.token))
    })
    socket.on('error', reject)
    socket.on('close', () => {
      clearTimeout(timer)
      reject(new Error('closed'))
    })
  })
}
