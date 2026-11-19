import "server-only";
import { Pool } from "pg";

const globalForPool = globalThis as typeof globalThis & { autosalesPool?: Pool };
export const db = globalForPool.autosalesPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined,
  max: 5,
  idleTimeoutMillis: 10_000,
});
if (process.env.NODE_ENV !== "production") globalForPool.autosalesPool = db;
