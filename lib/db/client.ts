import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

export type DrizzleDb = ReturnType<typeof drizzle<typeof schema>>;

// Tricky Quiz has no multi-tenant story like Hyphe (its sibling app, whose
// schema.ts this is a verbatim copy of): every duel is arbitrated on the
// same single Turso database — the one Hyphe's own getDuelDb() already
// hardcodes to Pierre's account — regardless of which of the two players is
// making the request. So unlike Hyphe's per-user connection pool
// (lib/db/client.ts there), this is just one shared connection, built
// directly from env vars pointed at that same database.
let cached: DrizzleDb | null = null;

// Long-hanging network requests otherwise wedge a request indefinitely —
// see Hyphe's lib/db/client.ts for the production incident this guards
// against (a single stuck fetch degraded every request for 52 minutes).
const QUERY_TIMEOUT_MS = 10_000;

function fetchWithTimeout(request: Request): Promise<Response> {
  return fetch(request, { signal: AbortSignal.timeout(QUERY_TIMEOUT_MS) });
}

export function getDb(): DrizzleDb {
  if (cached) return cached;
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url) throw new Error("TURSO_DATABASE_URL env var is not set");
  const client = createClient({ url, authToken, fetch: fetchWithTimeout });
  cached = drizzle(client, { schema });
  return cached;
}
