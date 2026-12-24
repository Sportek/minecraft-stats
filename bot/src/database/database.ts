import pg from 'pg'
import type { Config } from '../config.js'
import { SCHEMA } from './schema.js'

export type Database = pg.Pool

export async function connectDatabase(options: Config['database']): Promise<Database> {
  const pool = new pg.Pool({ ...options, max: 5 })
  pool.on('error', (error) => console.error('Database connection lost:', error))
  await pool.query(SCHEMA)
  return pool
}
