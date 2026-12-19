import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/utils/drizzle/schema";

type AppDb = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
  drizzleDb?: AppDb;
};

function getDb(): AppDb {
  if (globalForDb.drizzleDb) return globalForDb.drizzleDb;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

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

  const instance = drizzle(client, { schema });
  globalForDb.drizzleDb = instance;
  return instance;
}

// Lazy Proxy prevents throwing at module evaluation during Vercel build-time
// page-data collection when env vars are only injected at runtime.
export const db = new Proxy({} as AppDb, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
