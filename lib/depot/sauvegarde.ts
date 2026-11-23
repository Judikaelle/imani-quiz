import { writeFileSync } from "node:fs";
import type { Client, Row } from "@libsql/client";
import { estLocale, estUneBaseDeQuestionsDeTricky } from "@/lib/db/cible";

/**
 * Le nom d'une sauvegarde : la base lue, puis l'instant, à la seconde (UTC).
 *
 * Il ne portait que le jour, `duel-AAAA-MM-JJ.sql`, et la sauvegarde
 * s'écrivait par-dessus l'existant : la relancer après une migration ratée
 * remplaçait la copie saine du matin par celle de la base abîmée — la seule
 * copie, puisque Turso n'en garde aucune sur l'offre gratuite.
 *
 * La base y figure parce que rien d'autre ne la disait : prise avec le mauvais
 * fichier d'environnement, une sauvegarde de la base locale ressemblait trait
 * pour trait à celle de la production.
 *
 * Et laquelle des deux bases de Tricky Quiz : `duel-` pour la base de jeu,
 * `questions-` pour celle des questions, sauvegardée avec elle depuis la
 * bascule du 23 novembre 2026.
 */
export function nomDeSauvegarde(url: string, quand: Date, quoi: "duel" | "questions" = "duel"): string {
  const instant = `${quand.toISOString().slice(0, 19).replace(/:/g, "-")}Z`;
  return `${quoi}-${baseLue(url)}-${instant}.sql`;
}

/**
 * La base de questions à sauvegarder avec la base de jeu, ou ce qui l'empêche.
 *
 * Depuis le 23 novembre 2026, les questions sont à Tricky Quiz : plus aucune
 * sauvegarde quotidienne de Hyphe ne les copie, et c'est donc la nôtre qui
 * doit le faire. Mais le fichier d'environnement visait la base de Hyphe
 * jusque-là — et la sauvegarder sous le nom des questions de Tricky Quiz
 * ferait croire à une copie qu'on n'a pas. Seules les bases de questions
 * nommées dans lib/db/cible.ts passent, et un fichier local.
 */
export function baseDeQuestionsASauvegarder(url: string | undefined): { url: string } | { refus: string } {
  const correction =
    "Reporter dans .env.secrets.local les TURSO_DATABASE_URL et TURSO_AUTH_TOKEN de la production (Vercel), puis relancer.";
  if (!url) return { refus: `Base de questions NON sauvegardée : TURSO_DATABASE_URL n'est pas déclarée. ${correction}` };
  if (estLocale(url) || estUneBaseDeQuestionsDeTricky(url)) return { url };
  return {
    refus: `Base de questions NON sauvegardée : TURSO_DATABASE_URL vise ${url.split("?")[0]}, qui n'est pas une base de questions de Tricky Quiz — la base de Hyphe, d'avant la bascule ? ${correction}`,
  };
}

/** « locale » pour un fichier, l'hôte pour une base hébergée. */
function baseLue(url: string): string {
  if (url.startsWith("file:")) return "locale";
  try {
    return new URL(url).hostname.replace(/[^a-z0-9.-]/gi, "-") || "distante";
  } catch {
    return "distante";
  }
}

/**
 * Écrit une sauvegarde sans jamais en remplacer une autre.
 *
 * `wx` refuse un fichier qui existe déjà : deux sauvegardes lancées dans la
 * même seconde s'arrêtent sur une erreur plutôt que de s'écraser.
 */
export function ecrireSauvegarde(chemin: string, contenu: string): void {
  writeFileSync(chemin, contenu, { encoding: "utf8", flag: "wx" });
}

/**
 * Ce qu'on laisse dehors.
 *
 * `sqlite_%` est exclu par la requête : ce sont les tables internes du moteur,
 * que SQLite reconstruit tout seul. `__drizzle_migrations`, en revanche, est
 * sauvegardée — sans elle, une base restaurée ne sait plus quelles migrations
 * elle a déjà reçues, et `db:migrate` les rejouerait toutes pour échouer sur
 * la première table déjà existante.
 */
const IGNOREES = new Set(["_litestream_seq", "_litestream_lock"]);

const TABLES = "select name, sql from sqlite_master where type = 'table' and name not like 'sqlite_%'";

/** Une valeur, écrite comme SQLite la relira. */
export function citer(valeur: unknown): string {
  if (valeur === null || valeur === undefined) return "NULL";
  if (typeof valeur === "number") return String(valeur);
  if (typeof valeur === "bigint") return valeur.toString();
  if (valeur instanceof ArrayBuffer || ArrayBuffer.isView(valeur)) {
    const octets = new Uint8Array(valeur instanceof ArrayBuffer ? valeur : valeur.buffer);
    return `X'${Array.from(octets, (o) => o.toString(16).padStart(2, "0")).join("")}'`;
  }
  return `'${String(valeur).replace(/'/g, "''")}'`;
}

export interface Exportation {
  /** Le fichier entier, prêt à rejouer. */
  sql: string;
  /** Les tables, dans l'ordre du fichier, et ce que chacune a donné. */
  tables: { nom: string; lignes: number }[];
}

/**
 * La base de jeu entière, en SQL rejouable — lue d'un seul tenant.
 *
 * Elle était lue table après table : une quarantaine de requêtes, étalées sur
 * quelques secondes. Une partie jouée pendant ce temps s'y retrouvait à
 * moitié — la liste des parties lue avant qu'elle commence, ses réponses
 * après —, et la sauvegarde gardait des réponses à une partie qu'elle ne
 * contenait pas. La restauration passait, les clés étrangères y étant
 * coupées ; les lignes restaient orphelines.
 *
 * Tout part désormais dans un seul lot de lecture (`batch`, mode « read ») :
 * une transaction en lecture seule, donc la base à un seul instant — et un
 * aller-retour au lieu d'une quarantaine. Seule la liste des tables se lit
 * avant, pour savoir quoi demander ; le lot la relit, et la sauvegarde
 * s'arrête si elle a changé entre-temps : une migration lancée au même
 * moment mêlerait deux schémas.
 *
 * Le prix : toute la base tient dans une seule réponse. Moins de deux
 * mégaoctets le 4 octobre 2026, pour cinq mille lignes ; à revoir si elle
 * grossit de plusieurs ordres de grandeur.
 */
export async function exporterLaBase(db: Client, entete: string[]): Promise<Exportation> {
  const sansIgnorees = (lignes: Row[]) =>
    lignes.map((r) => ({ nom: String(r.name), sql: String(r.sql) })).filter((t) => !IGNOREES.has(t.nom));
  const tables = sansIgnorees((await db.execute(TABLES)).rows);

  const [relues, index, ...contenus] = await db.batch(
    [
      TABLES,
      "select tbl_name, sql from sqlite_master where type = 'index' and sql is not null",
      ...tables.map((t) => `select * from \`${t.nom}\``),
    ],
    "read",
  );
  const noms = (liste: { nom: string }[]) => liste.map((t) => t.nom).sort().join(",");
  if (noms(sansIgnorees(relues.rows)) !== noms(tables)) {
    throw new Error("Les tables ont changé pendant la sauvegarde — une migration au même moment ? Relance-la.");
  }

  const morceaux = [...entete, "PRAGMA foreign_keys = OFF;", "BEGIN TRANSACTION;", ""];
  const resume: Exportation["tables"] = [];
  tables.forEach((table, rang) => {
    const lignes = contenus[rang];
    morceaux.push(`DROP TABLE IF EXISTS \`${table.nom}\`;`, `${table.sql};`);
    const colonnes = lignes.columns.map((c) => `\`${c}\``).join(", ");
    for (const ligne of lignes.rows) {
      const valeurs = lignes.columns.map((c) => citer(ligne[c])).join(", ");
      morceaux.push(`INSERT INTO \`${table.nom}\` (${colonnes}) VALUES (${valeurs});`);
    }
    // Les index sont recréés après les données : les poser avant ferait
    // indexer chaque insertion, pour rien.
    for (const i of index.rows) if (String(i.tbl_name) === table.nom) morceaux.push(`${i.sql};`);
    morceaux.push("");
    resume.push({ nom: table.nom, lignes: lignes.rows.length });
  });
  morceaux.push("COMMIT;", "PRAGMA foreign_keys = ON;", "");
  return { sql: morceaux.join("\n"), tables: resume };
}
