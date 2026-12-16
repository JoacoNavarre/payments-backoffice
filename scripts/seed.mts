import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema.ts";
import type { Db } from "../src/db/client.ts";
import { seed } from "../src/db/seed.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const client = postgres(url, { max: 1 });
await seed(drizzle(client, { schema }) as unknown as Db, { now: new Date() });
await client.end();
console.log("Demo data seeded (existing rows are kept)");
