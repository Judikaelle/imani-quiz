/**
 * Remet à zéro les bases des parcours, avant que leur serveur ne se lève.
 *
 * Lancé par la commande du serveur des parcours (playwright.config.ts), avec
 * leur environnement : ce sont donc toujours les fichiers d'E2E_ENV qui
 * partent. Voir lib/depot/vider-e2e.ts pour ce qu'il refuse d'effacer.
 */
import { rmSync } from "node:fs";
import { fichiersDeLaBaseDeParcours } from "@/lib/depot/vider-e2e";

for (const url of [process.env.TURSO_DATABASE_URL, process.env.TURSO_DUEL_DATABASE_URL]) {
  for (const fichier of fichiersDeLaBaseDeParcours(url)) rmSync(fichier, { force: true });
}
console.log("Bases des parcours remises à zéro.");
