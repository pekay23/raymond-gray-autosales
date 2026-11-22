import "server-only";
import { Pool } from "pg";

const globalForPool = globalThis as typeof globalThis & { autosalesPool?: Pool };

const connectionString = process.env.DATABASE_URL;

export const db = connectionString
  ? (globalForPool.autosalesPool ?? new Pool({
      connectionString,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined,
      max: 5,
      idleTimeoutMillis: 10_000,
    }))
  : undefined;

if (process.env.NODE_ENV !== "production" && connectionString) globalForPool.autosalesPool = db;