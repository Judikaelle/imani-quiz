import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Tout `fetch` du navigateur dit quoi faire quand il rate.
 *
 * Une promesse rejetée sans gestionnaire remonte en « unhandled rejection »,
 * que `RapporteurErreurs` envoie au serveur : elle atterrit donc dans la table
 * des erreurs, avec une pile vide et un message du navigateur.
 *
 * Ce n'est pas théorique. `MenuMusic` est monté dans la mise en page du menu,
 * donc à chaque connexion : sa requête de liste de musiques était encore en vol
 * quand le document partait, et Firefox la rejetait avec « NetworkError when
 * attempting to fetch resource ». **Quatre-vingt-sept lignes** de ce message
 * dans la base des parcours — au point qu'une enquête sur une panne du mode
 * Entraînement a pris ce bruit pour sa meilleure piste, et a cherché du mauvais
 * côté une demi-journée.
 *
 * Le journal des erreurs ne sert qu'à condition que ce qu'on y lit veuille dire
 * quelque chose.
 */

const RACINES = ["components", "app"];
/** De quoi contenir la chaîne `.then(...).then(...).catch(...)` la plus longue du dépôt. */
const PORTEE = 800;

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return fichiers(chemin);
    return /\.tsx?$/.test(nom) && !nom.endsWith(".test.ts") ? [chemin] : [];
  });
}

describe("les requêtes du navigateur", () => {
  it("disent toutes quoi faire quand elles ratent", () => {
    const nus: string[] = [];
    for (const chemin of RACINES.flatMap(fichiers)) {
      const source = readFileSync(chemin, "utf8");
      // Les routes et actions serveur n'ont pas ce problème : leur rejet
      // remonte à Next, qui en fait une réponse. Seul le navigateur laisse
      // une promesse rejetée sans personne pour l'attraper.
      if (!source.startsWith('"use client"')) continue;
      for (let i = source.indexOf("fetch("); i !== -1; i = source.indexOf("fetch(", i + 1)) {
        const suite = source.slice(i, i + PORTEE);
        const avant = source.slice(Math.max(0, i - 300), i);
        const couvert = suite.includes(".catch(") || /\btry\s*\{/.test(avant);
        if (!couvert) nus.push(`${chemin}:${source.slice(0, i).split("\n").length}`);
      }
    }
    assert.deepEqual(nus, [], `des requêtes sans filet : ${nus.join(", ")}`);
  });
});
