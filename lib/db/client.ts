import { type Client, createClient, type InStatement } from "@libsql/client";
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

/**
 * Une lecture dont la connexion lâche est relancée, une fois.
 *
 * Turso ferme les connexions laissées ouvertes, et une fonction qui se
 * réveille peut partir sur l'une d'elles : « other side closed », et la page
 * tombait — trois fois en un mois. Les lectures seulement : une écriture a pu
 * passer avant la coupure, la rejouer l'écrirait deux fois. Un délai dépassé
 * n'est pas une coupure, et ne se relance pas non plus.
 */
function relireApresUneCoupure(client: Client): Client {
  const executer = client.execute.bind(client) as (stmt: InStatement) => ReturnType<Client["execute"]>;
  client.execute = async (requete: InStatement | string, args?: unknown) => {
    const stmt = (typeof requete === "string" && args !== undefined ? { sql: requete, args } : requete) as InStatement;
    try {
      return await executer(stmt);
    } catch (e) {
      const lecture = /^\s*select\b/i.test(typeof stmt === "string" ? stmt : stmt.sql);
      if (!lecture || (e as Error).message !== "fetch failed") throw e;
      return executer(stmt);
    }
  };
  return client;
}

function connect(url: string, authToken: string | undefined): DrizzleDb {
  const existing = cached.get(url);
  if (existing) return existing;
  // `timeout` ne vaut que pour un fichier local, que les parcours lisent pendant que le serveur y écrit : sans lui, « database is locked » tombe aussitôt.
  const db = drizzle(relireApresUneCoupure(createClient({ url, authToken, fetch: fetchWithTimeout, timeout: 5_000 })), { schema });
  cached.set(url, db);
  return db;
}

/**
 * La base de questions : les questions, leurs fiches et leurs thèmes.
 *
 * À Tricky Quiz depuis le 23 novembre 2026 (`tricky-quiz-questions`) ; elle
 * était à Hyphe avant, qui les rédige toujours. Tricky Quiz en lit quatre
 * tables, et n'y écrit que les retouches de Debug › Corpus
 * (lib/debug/retouche.ts) et les nouvelles questions qu'il importe
 * (scripts/importer-questions.ts). Un jeton en lecture seule couperait les
 * retouches sans un mot. Les statistiques de séance de Pierre n'y partent
 * plus depuis le 20 novembre 2026 (lib/depot/garde-stats-hyphe.test.ts).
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
