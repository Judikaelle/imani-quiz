/**
 * Efface les parties qui n'ont jamais été jouées — duels, parties à
 * plusieurs, et salons de Playoffs des deux. Les règles, et pourquoi une
 * partie terminée n'est jamais touchée : voir lib/db/purge.ts.
 *
 * Usage — `npm run purger` lit lui-même .env.secrets.local : les secrets ne
 * s'exportent pas dans le shell (voir lib/depot/garde-secrets.test.ts).
 *   npm run purger              # annonce ce qu'il ferait
 *   npm run purger -- --vraiment
 */
import { createClient } from "@libsql/client";
import { purgerVieillesParties } from "@/lib/db/purge";

/** Assez pour qu'un salon oublié un soir soit encore là le lendemain. */
const JOURS = 30;

async function main() {
  const url = process.env.TURSO_DUEL_DATABASE_URL;
  if (!url) throw new Error("TURSO_DUEL_DATABASE_URL manquante");
  // Annoncée avant d'effacer quoi que ce soit, comme le font la migration et
  // la sauvegarde : c'est le fichier d'environnement qui choisit la base.
  console.log(url.startsWith("file:") ? "Base de jeu LOCALE :" : "Base de jeu DISTANTE :", url);
  const db = createClient({ url, authToken: process.env.TURSO_DUEL_AUTH_TOKEN });
  const vraiment = process.argv.includes("--vraiment");
  const seuil = Math.floor(Date.now() / 1000) - JOURS * 24 * 3600;

  const { categories, effacees } = await purgerVieillesParties(db, seuil, vraiment);
  if (categories.length === 0) {
    console.log(`Rien à effacer : aucun salon ni abandon de plus de ${JOURS} jours.`);
    return;
  }
  for (const c of categories) console.log(`${c.quoi} : ${c.n} de plus de ${JOURS} jours, jamais jouée(s)`);
  console.log("(Les parties terminées ne sont jamais touchées, ni un match qui en a une.)");

  if (!vraiment) {
    console.log("\nRien n'a été effacé. Relancer avec --vraiment.");
    return;
  }
  console.log(`\n${effacees} partie(s) ou match(s) effacé(s).`);
}

main();
