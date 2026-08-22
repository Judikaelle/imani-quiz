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
const cached = new Map<string, DrizzleDb>();

// Long-hanging network requests otherwise wedge a request indefinitely —
// see Hyphe's lib/db/client.ts for the production incident this guards
// against (a single stuck fetch degraded every request for 52 minutes).
const QUERY_TIMEOUT_MS = 10_000;

function fetchWithTimeout(request: Request): Promise<Response> {
  return fetch(request, { signal: AbortSignal.timeout(QUERY_TIMEOUT_MS) });
}

function connect(url: string, authToken: string | undefined): DrizzleDb {
  const existing = cached.get(url);
  if (existing) return existing;
  const db = drizzle(createClient({ url, authToken, fetch: fetchWithTimeout }), { schema });
  cached.set(url, db);
  return db;
}

/**
 * La base de contenu : les questions, les documents et leurs types.
 *
 * Elle appartient à Hyphe, qui les rédige. Tricky Quiz n'y écrit pas et ne la
 * migre pas — il en lit quatre tables, et seulement les colonnes dont il a
 * besoin.
 */
export function getDb(): DrizzleDb {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error("TURSO_DATABASE_URL env var is not set");
  return connect(url, process.env.TURSO_AUTH_TOKEN);
}

/**
 * La base de jeu : duel_session, duel_answer, duel_match.
 *
 * Elle appartient à Tricky Quiz, qui est seul à l'écrire et à la migrer. Ce
 * partage suit le droit d'écriture, pas l'emplacement des données : aucune
 * requête ne joint une table de duel à une table de contenu, et aucune clé
 * étrangère ne traverse — c'est ce qui permet deux connexions sans réécrire
 * une seule requête.
 *
 * Sans TURSO_DUEL_DATABASE_URL, on retombe sur la base de contenu, c'est-à-dire
 * exactement le comportement d'avant le découpage. La couture peut donc être
 * livrée avant que les données ne bougent, et le basculement se fait en posant
 * une variable d'environnement plutôt qu'en déployant.
 */
export function getDuelDb(): DrizzleDb {
  const url = process.env.TURSO_DUEL_DATABASE_URL;
  if (!url) return getDb();
  return connect(url, process.env.TURSO_DUEL_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN);
}
