import pg from 'pg';
import { config } from './config.js';

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// Every query uses placeholders ($1, $2...): pg sends values separately from the SQL,
// so user input can never change the query (no SQL injection).
export async function query<T extends pg.QueryResultRow = any>(sql: string, params: unknown[] = []) {
  const result = await pool.query<T>(sql, params);
  return result.rows;
}
