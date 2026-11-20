import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { adresseDeLaBaseDeJeu } from "./cible";
import * as schema from "./schema";

export type DrizzleDb = ReturnType<typeof drizzle<typeof schema>>;

// Tricky Quiz has no multi-tenant story like Hyphe (its sibling app, whose
// schema.ts this one started as a copy of — reduced since to the content
// tables Tricky Quiz reads or writes): every duel is arbitrated on the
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
 * Elle appartient à Hyphe, qui les rédige, et Tricky Quiz ne la migre pas. Il
 * en lit quatre tables, seulement les colonnes dont il a besoin, et y écrit
 * deux choses : les statistiques de séance de Pierre, à qui elle appartient —
 * `quiz_session` et `quiz_attempt`, pour aucun autre compte
 * (lib/stats/envoi.ts, retiré le 20 novembre 2026 : voir lib/depot/garde-stats-hyphe.test.ts) —, et les retouches de questions faites depuis
 * Debug › Corpus (lib/debug/retouche.ts). Rien d'autre. Un jeton en lecture
 * seule couperait ces deux écritures sans un mot.
 */
export function getDb(): DrizzleDb {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error("TURSO_DATABASE_URL env var is not set");
  return connect(url, process.env.TURSO_AUTH_TOKEN);
}

/**
 * La base de jeu : toutes les tables de lib/db/duel-schema.ts — duels, parties
 * à plusieurs, entraînement, journal d'erreurs, signalements, tentatives.
 *
 * Elle appartient à Tricky Quiz, qui est seul à l'écrire et à la migrer. Ce
 * partage suit le droit d'écriture, pas l'emplacement des données : aucune
 * requête ne joint une table de duel à une table de contenu, et aucune clé
 * étrangère ne traverse — c'est ce qui permet deux connexions sans réécrire
 * une seule requête.
 *
 * Sans TURSO_DUEL_DATABASE_URL, on retombe sur la base de contenu — mais pour
 * un fichier local seulement : c'est le démarrage rapide du README, qui n'en
 * déclare qu'une. Sur une base de contenu distante, le repli écrivait les
 * parties dans la base de Hyphe, sans rien dire ; il lève maintenant une
 * erreur qui dit quoi faire (lib/db/cible.ts).
 */
export function getDuelDb(): DrizzleDb {
  const url = adresseDeLaBaseDeJeu(process.env);
  // Le repli, local par construction : adresseDeLaBaseDeJeu a levé sinon. Ni
  // l'une ni l'autre déclarée : getDb() dit laquelle manque.
  if (!url || !process.env.TURSO_DUEL_DATABASE_URL) return getDb();
  return connect(url, process.env.TURSO_DUEL_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN);
}
