import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";
import { logger } from "./lib/logger";

export type Db = MySql2Database<typeof schema>;

let _db: Db | null = null;
let _pool: mysql.Pool | null = null;

export function getDb(): Db | null {
  if (_db) return _db;

  const url = process.env.DATABASE_URL;
  if (!url) {
    logger.warn(
      "DATABASE_URL is not set. API routes that need the database will return 503 until configured.",
    );
    return null;
  }

  // Lazy-connect so the server can boot without a DB.
  _pool = mysql.createPool({
    uri: url,
    ssl: { rejectUnauthorized: true },
  });
  _db = drizzle(_pool, { schema, mode: "default" });
  return _db;
}

export async function pingDb(): Promise<boolean> {
  if (!_pool) return false;
  try {
    const conn = await _pool.getConnection();
    conn.release();
    return true;
  } catch (err) {
    logger.error({ err }, "Database connection failed");
    return false;
  }
}

export { schema };

