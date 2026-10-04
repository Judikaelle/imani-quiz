/**
 * Recopie les parties de la base de contenu vers la base de jeu.
 *
 * À passer une seule fois, au moment du découpage : les tables duel_* vivaient
 * dans la base partagée avec Hyphe, elles vivent désormais dans la base propre
 * à Tricky Quiz. Les originaux ne sont pas supprimés, mais ils ne sont plus un
 * retour en arrière : la base de Hyphe n'a que duel_session, duel_answer et
 * duel_match, dans leur forme d'avant le découpage, et aucune des tables
 * venues depuis. Retirer TURSO_DUEL_DATABASE_URL ne retombe d'ailleurs plus
 * sur elle : getDuelDb() refuse ce repli vers une base distante
 * (lib/db/cible.ts).
 *
 * Usage :
 *   TURSO_DATABASE_URL=… TURSO_AUTH_TOKEN=… \
 *   TURSO_DUEL_DATABASE_URL=… TURSO_DUEL_AUTH_TOKEN=… \
 *   npx tsx scripts/copy-duel-data.ts [--vraiment]
 *
 * Sans --vraiment, le script se contente d'annoncer ce qu'il ferait.
 */
import { createClient, type Client } from "@libsql/client";

/** L'ordre compte : les clés étrangères vont de duel_answer à duel_session à duel_match. */
const TABLES = ["duel_match", "duel_session", "duel_answer"] as const;

function ouvrir(url: string | undefined, token: string | undefined, quoi: string): Client {
  if (!url) throw new Error(`${quoi} : URL manquante`);
  return createClient({ url, authToken: token });
}

async function compter(db: Client, table: string): Promise<number> {
  return Number((await db.execute(`select count(*) as n from ${table}`)).rows[0].n);
}

async function main() {
  const vraiment = process.argv.includes("--vraiment");
  const source = ouvrir(process.env.TURSO_DATABASE_URL, process.env.TURSO_AUTH_TOKEN, "source (contenu)");
  const cible = ouvrir(process.env.TURSO_DUEL_DATABASE_URL, process.env.TURSO_DUEL_AUTH_TOKEN, "cible (jeu)");
  console.log(`source : ${process.env.TURSO_DATABASE_URL}`);
  console.log(`cible  : ${process.env.TURSO_DUEL_DATABASE_URL}\n`);

  // Une cible non vide signifie que la copie a déjà eu lieu : la refaire
  // dupliquerait les parties, et il n'y a pas de raison légitime d'insister.
  for (const table of TABLES) {
    const dejaLa = await compter(cible, table);
    if (dejaLa > 0) throw new Error(`${table} contient déjà ${dejaLa} lignes dans la cible — copie refusée`);
  }

  for (const table of TABLES) {
    const rows = (await source.execute(`select * from ${table}`)).rows;
    console.log(`${table.padEnd(14)} ${String(rows.length).padStart(5)} lignes`);
    if (!vraiment || rows.length === 0) continue;

    const colonnes = Object.keys(rows[0]);
    const trous = colonnes.map(() => "?").join(", ");
    // Par lots : une transaction par table garde la cible cohérente si le
    // réseau lâche en cours de route.
    const tx = await cible.transaction("write");
    try {
      for (const row of rows) {
        await tx.execute({
          sql: `insert into ${table} (${colonnes.map((c) => `"${c}"`).join(", ")}) values (${trous})`,
          args: colonnes.map((c) => row[c] as never),
        });
      }
      await tx.commit();
    } catch (e) {
      await tx.rollback();
      throw e;
    }
  }

  console.log(vraiment ? "\nCopie terminée." : "\nEssai à blanc — relancer avec --vraiment pour copier.");
  if (vraiment) {
    for (const table of TABLES) console.log(`${table.padEnd(14)} cible : ${await compter(cible, table)} lignes`);
  }
}

main().catch((e) => {
  console.error("ÉCHEC :", e.message);
  process.exit(1);
});
