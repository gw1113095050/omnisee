import { Pool } from "pg";

const globalForPool = globalThis as unknown as { _pool: Pool | undefined };

function createPool(): Pool {
  return new Pool({
    connectionString: process.env.DATABASE_URL,
    max: process.env.NODE_ENV === "development" ? 5 : 20,
    idleTimeoutMillis: 30000,
  });
}

const pool = globalForPool._pool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForPool._pool = pool;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await pool.query(text, params);
  return result.rows as T[];
}

export async function queryOne<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
