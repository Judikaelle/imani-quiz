import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

/**
 * « Réessayer » doit redemander au serveur.
 *
 * Next 16.3 donne deux gestes aux écrans d'erreur : `reset()` refait le rendu
 * de ce qu'il a déjà, `retry()` le redemande d'abord au serveur — voir
 * node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md.
 * Les nôtres appelaient `reset` : sur une panne du serveur — une base sans sa
 * migration, le 4 octobre —, « Réessayer » rejouait la réponse cassée, et seul
 * un rechargement de la page tirait d'affaire.
 */
const RACINE = join(import.meta.dirname, "..", "..");

for (const fichier of ["error.tsx", "global-error.tsx"]) {
  test(`app/${fichier} : « Réessayer » redemande au serveur`, () => {
    const source = readFileSync(join(RACINE, "app", fichier), "utf8");
    assert.match(source, /onClick=\{retry\}/, "le bouton doit appeler retry");
    assert.match(source, /retry: \(\) => void/, "l'écran doit recevoir retry de Next");
    assert.doesNotMatch(source, /onClick=\{reset\}/);
  });
}
