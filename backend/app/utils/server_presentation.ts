import type Server from '#models/server'
import env from '#start/env'

const DEFAULT_PORT = 25565

export const displayAddress = (server: Server) =>
  server.port === DEFAULT_PORT ? server.address : `${server.address}:${server.port}`

/** Public address of the server icon, only when the files are served by a CDN. */
export const serverIconUrl = (server: Server) => {
  const base = env.get('S3_CDN_URL')?.replace(/\/$/, '')
  return base && server.imageUrl ? `${base}${server.imageUrl}.png` : null
}
