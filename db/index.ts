import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/utils/drizzle/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured");
}

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.postgresClient ??
  postgres(connectionString, {
    prepare: false,
    fetch_types: false,
    max: 8,
    idle_timeout: 20,
    connect_timeout: 10,
    max_lifetime: 60 * 5,
    keep_alive: 10,
    // Disable query pipelining (default 100) for Supavisor transaction pooling;
    // omitted from postgres@3.4.9 type definitions but supported at runtime.
    max_pipeline: 1,
  } as Parameters<typeof postgres>[1]);

if (process.env.NODE_ENV !== "production") {
  globalForDb.postgresClient = client;
}

export const db = drizzle(client, { schema });
