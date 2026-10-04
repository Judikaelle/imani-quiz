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
 * une autre. Elle lit toute la base d'un seul lot de lecture, donc à un seul
 * instant : une partie jouée pendant la sauvegarde y est entière ou absente,
 * jamais à moitié — voir lib/depot/sauvegarde.ts.
 *
 * Usage — `npm run sauvegarde` lit lui-même .env.secrets.local : les secrets
 * ne s'exportent pas dans le shell (voir lib/depot/garde-secrets.test.ts).
 *   npm run sauvegarde                      # dans data/sauvegardes/
 *   npm run sauvegarde -- --vers /ailleurs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { ecrireSauvegarde, exporterLaBase, nomDeSauvegarde } from "@/lib/depot/sauvegarde";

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

  const { sql, tables } = await exporterLaBase(db, [
    `-- Sauvegarde de la base de jeu de Tricky Quiz`,
    `-- ${debut.toISOString()}`,
    `-- ${base}`,
  ]);
  let total = 0;
  for (const table of tables) {
    console.log(`${table.nom} : ${table.lignes} ligne(s)`);
    total += table.lignes;
  }

  const chemin = join(dossier, nomDeSauvegarde(url, debut));
  ecrireSauvegarde(chemin, sql);
  console.log(`\n${total} ligne(s) au total → ${chemin}`);
}

main();
