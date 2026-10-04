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
 * Chaque sauvegarde porte la base lue et l'instant, et n'en remplace jamais
 * une autre — voir lib/depot/sauvegarde.ts.
 *
 * Usage — `npm run sauvegarde` lit lui-même .env.secrets.local : les secrets
 * ne s'exportent pas dans le shell (voir lib/depot/garde-secrets.test.ts).
 *   npm run sauvegarde                      # dans data/sauvegardes/
 *   npm run sauvegarde -- --vers /ailleurs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { ecrireSauvegarde, nomDeSauvegarde } from "@/lib/depot/sauvegarde";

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
  // Annoncée avant de lire, comme le fait la migration : c'est le fichier
  // d'environnement qui choisit la base, et rien d'autre ne le dit. Sans sa
  // chaîne de requête, qui peut porter un jeton : la ligne part aussi dans le
  // fichier.
  const base = `${url.startsWith("file:") ? "Base de jeu LOCALE :" : "Base de jeu DISTANTE :"} ${url.split("?")[0]}`;
  console.log(base);
  const db = createClient({ url, authToken: process.env.TURSO_DUEL_AUTH_TOKEN });
  const debut = new Date();

  const dossier = process.argv.includes("--vers")
    ? process.argv[process.argv.indexOf("--vers") + 1]
    : join("data", "sauvegardes");
  mkdirSync(dossier, { recursive: true });

  const tables = (
    await db.execute("select name, sql from sqlite_master where type = 'table' and name not like 'sqlite_%'")
  ).rows.filter((r) => !IGNOREES.has(String(r.name)));

  const morceaux: string[] = [
    `-- Sauvegarde de la base de jeu de Tricky Quiz`,
    `-- ${debut.toISOString()}`,
    `-- ${base}`,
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
  const chemin = join(dossier, nomDeSauvegarde(url, debut));
  ecrireSauvegarde(chemin, morceaux.join("\n"));
  console.log(`\n${total} ligne(s) au total → ${chemin}`);
}

main();
