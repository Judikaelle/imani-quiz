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
 * Et la base de questions avec elle, dans un second fichier, depuis le
 * 23 novembre 2026 : les questions sont passées de Hyphe à Tricky Quiz, et
 * plus aucune sauvegarde de Hyphe ne les copie. Une base de jeu restaurée
 * sans sa base de questions retrouve toutes les parties et tous les scores,
 * mais plus les énoncés. Une base de questions qui n'est pas celle de Tricky
 * Quiz est refusée, et le refus fait échouer la commande : la base de jeu
 * est sauvegardée quand même, mais personne ne doit croire avoir les deux.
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
import { baseDeQuestionsASauvegarder, ecrireSauvegarde, exporterLaBase, nomDeSauvegarde } from "@/lib/depot/sauvegarde";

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

  const questions = baseDeQuestionsASauvegarder(process.env.TURSO_DATABASE_URL);
  if ("refus" in questions) {
    console.error(`\n${questions.refus}`);
    process.exit(1);
  }
  const enTete = `${questions.url.startsWith("file:") ? "Base de questions LOCALE :" : "Base de questions DISTANTE :"} ${questions.url.split("?")[0]}`;
  console.log(`\n${enTete}`);
  const dbQuestions = createClient({ url: questions.url, authToken: process.env.TURSO_AUTH_TOKEN });
  const exportQuestions = await exporterLaBase(dbQuestions, [
    `-- Sauvegarde de la base de questions de Tricky Quiz`,
    `-- ${debut.toISOString()}`,
    `-- ${enTete}`,
  ]);
  let totalQuestions = 0;
  for (const table of exportQuestions.tables) totalQuestions += table.lignes;
  const quiz = exportQuestions.tables.find((t) => t.nom === "quiz_question")?.lignes ?? 0;
  const cheminQuestions = join(dossier, nomDeSauvegarde(questions.url, debut, "questions"));
  ecrireSauvegarde(cheminQuestions, exportQuestions.sql);
  console.log(`${quiz} question(s), ${totalQuestions} ligne(s) au total → ${cheminQuestions}`);
}

main();
