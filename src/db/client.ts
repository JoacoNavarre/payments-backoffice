import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import { seed } from "./seed";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

/**
 * Postgres when DATABASE_URL is set (Neon in production).
 * Otherwise an in-process PGlite database, migrated and seeded on first use,
 * so the app runs with zero setup for local dev and demos.
 */
async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    // prepare: false keeps it compatible with poolers (Neon, Supabase).
    return drizzle(postgres(url, { prepare: false, max: 5 }), { schema }) as unknown as Db;
  }
  return createMemoryDb();
}

export async function createMemoryDb(opts: { seed?: boolean; now?: Date } = {}): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  if (opts.seed !== false) await seed(db as unknown as Db, { now: opts.now ?? new Date() });
  return db as unknown as Db;
}

// Survive dev hot reloads without re-seeding.
const globalForDb = globalThis as unknown as { __backofficeDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  globalForDb.__backofficeDb ??= connect();
  return globalForDb.__backofficeDb;
}
