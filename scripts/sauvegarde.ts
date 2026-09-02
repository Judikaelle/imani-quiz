/**
 * Exporte la base de jeu dans un fichier SQL rejouable.
 *
 * Turso ne garde pas d'historique sur l'offre gratuite : une base perdue, ce
 * sont toutes les parties, toutes les statistiques et tout le journal des
 * erreurs. Rien ne sauvegardait quoi que ce soit — `copy-duel-data.ts` est un
 * script de déménagement ponctuel, pas une sauvegarde.
 *
 * Le fichier produit contient les CREATE tels que la base les déclare, puis un
 * INSERT par ligne. Il se rejoue avec `sqlite3 nouvelle.db < fichier.sql`, ou
 * se relit à l'œil : c'est du texte, ce qui est exactement ce qu'on veut d'une
 * sauvegarde qu'on ouvrira peut-être dans un an.
 *
 * Ce qui n'y est pas : le contenu. Les questions appartiennent à Hyphe et
 * vivent dans l'autre base — celle-ci ne garde que les identifiants qui les
 * désignent. Une base de jeu restaurée sans sa base de contenu retrouve toutes
 * les parties et tous les scores, mais plus les énoncés.
 *
 * Usage :
 *   set -a; . ./.env.secrets.local; set +a
 *   npm run sauvegarde            # dans data/sauvegardes/
 *   npm run sauvegarde -- --vers /ailleurs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";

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

function citer(valeur: unknown): string {
  if (valeur === null || valeur === undefined) return "NULL";
  if (typeof valeur === "number") return String(valeur);
  if (typeof valeur === "bigint") return valeur.toString();
  if (valeur instanceof ArrayBuffer || ArrayBuffer.isView(valeur)) {
    const octets = new Uint8Array(valeur instanceof ArrayBuffer ? valeur : valeur.buffer);
    return `X'${Array.from(octets, (o) => o.toString(16).padStart(2, "0")).join("")}'`;
  }
  return `'${String(valeur).replace(/'/g, "''")}'`;
}

async function main() {
  const url = process.env.TURSO_DUEL_DATABASE_URL;
  if (!url) throw new Error("TURSO_DUEL_DATABASE_URL manquante");
  const db = createClient({ url, authToken: process.env.TURSO_DUEL_AUTH_TOKEN });

  const dossier = process.argv.includes("--vers")
    ? process.argv[process.argv.indexOf("--vers") + 1]
    : join("data", "sauvegardes");
  mkdirSync(dossier, { recursive: true });

  const tables = (
    await db.execute("select name, sql from sqlite_master where type = 'table' and name not like 'sqlite_%'")
  ).rows.filter((r) => !IGNOREES.has(String(r.name)));

  const morceaux: string[] = [
    `-- Sauvegarde de la base de jeu de Tricky Quiz`,
    `-- ${new Date().toISOString()}`,
    "PRAGMA foreign_keys = OFF;",
    "BEGIN TRANSACTION;",
    "",
  ];
  let total = 0;

  for (const table of tables) {
    const nom = String(table.name);
    morceaux.push(`DROP TABLE IF EXISTS \`${nom}\`;`, `${table.sql};`);
    const lignes = await db.execute(`select * from \`${nom}\``);
    for (const ligne of lignes.rows) {
      const colonnes = lignes.columns.map((c) => `\`${c}\``).join(", ");
      const valeurs = lignes.columns.map((c) => citer((ligne as Record<string, unknown>)[c])).join(", ");
      morceaux.push(`INSERT INTO \`${nom}\` (${colonnes}) VALUES (${valeurs});`);
    }
    // Les index sont recréés après les données : les poser avant ferait
    // indexer chaque insertion, pour rien.
    const index = (
      await db.execute({
        sql: "select sql from sqlite_master where type = 'index' and tbl_name = ? and sql is not null",
        args: [nom],
      })
    ).rows;
    for (const i of index) morceaux.push(`${i.sql};`);
    morceaux.push("");
    total += lignes.rows.length;
    console.log(`${nom} : ${lignes.rows.length} ligne(s)`);
  }

  morceaux.push("COMMIT;", "PRAGMA foreign_keys = ON;", "");
  const jour = new Date().toISOString().slice(0, 10);
  const chemin = join(dossier, `duel-${jour}.sql`);
  writeFileSync(chemin, morceaux.join("\n"), "utf8");
  console.log(`\n${total} ligne(s) au total → ${chemin}`);
}

main();
