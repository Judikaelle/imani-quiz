import { getDb, type DrizzleDb } from "@/lib/db/client";

// Duels only ever live in one arbiter database, regardless of who's host or
// guest — Tricky Quiz has a single Turso connection (see lib/db/client.ts),
// pointed at the same database Hyphe's own getDuelDb() already hardcoded to
// Pierre's account before this feature was extracted here.
export function getDuelDb(): DrizzleDb {
  return getDb();
}
