import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Le hook d'avant poussée vérifie-t-il encore TOUT ?
 *
 * Il n'y a plus d'intégration continue. Elle coûtait vingt-quatre minutes de
 * runner privé par poussée — dont vingt-deux pour les parcours, joués une fois
 * par moteur — et le quota a lâché le 2026-09-14, un soir de sept livraisons :
 * le travail « deployer » n'a même pas démarré, et la production est restée
 * une version en arrière sans que rien ne le dise ici.
 *
 * Tout est donc redescendu dans le hook, où c'est gratuit et plus tôt. Mais un
 * hook est un script : on y ajoute une étape en trois secondes, on en retire
 * une aussi vite, et il n'y a plus d'autre filet derrière. D'où cette liste,
 * qui est le contrat.
 *
 * Elle remplace le garde de concurrence de l'ancienne CI, devenu sans objet :
 * deux poussées rapprochées y lançaient deux déploiements dont l'ordre
 * n'était pas garanti — le 2026-09-13, le plus ancien avait gagné la course et
 * la production était revenue en arrière toute seule. Un déploiement demandé à
 * la main, une fois, ne court contre personne.
 */
const HOOK = readFileSync(join(import.meta.dirname, "..", "..", ".githooks", "pre-push"), "utf8");

/**
 * Ce que le script FAIT, sans ce qu'il raconte.
 *
 * Les commentaires du hook nomment les commandes voisines — celle du
 * déploiement, celle qui passe outre — et une recherche naïve les prend pour
 * des appels.
 */
const EXECUTE = HOOK.split("\n")
  .filter((l) => !l.trimStart().startsWith("#"))
  .join("\n");

/** Ce qui doit tourner avant qu'une poussée ne parte, et la commande qui le fait. */
const ETAPES: [string, RegExp][] = [
  ["l'identité des commits", /run identite/],
  ["le lint", /run lint/],
  ["les tests unitaires", /executer test/],
  ["la construction et le typage", /run build/],
  ["les parcours de bout en bout", /run e2e/],
];

describe("le garde d'avant poussée", () => {
  for (const [quoi, commande] of ETAPES) {
    it(`lance ${quoi}`, () => {
      assert.match(EXECUTE, commande, `${quoi} ne tourne plus avant la poussée, et plus rien ne le rattrape`);
    });
  }

  it("refuse au premier rouge", () => {
    // Sans `set -e`, le script enchaîne les étapes suivantes et rend zéro :
    // la poussée partirait après un lint rouge, en l'ayant affiché.
    assert.match(EXECUTE, /^set -e$/m);
  });

  it("ne déploie pas lui-même", () => {
    // Pousser met à l'abri, déployer sert aux joueurs. Coudre les deux ferait
    // partir en production tout ce qui passe au vert, y compris ce qu'on
    // voulait seulement sauvegarder.
    // Une invocation commence la ligne ; le message de fin, lui, nomme la
    // commande pour qui vient de pousser — c'est le bon endroit pour la dire.
    assert.doesNotMatch(EXECUTE, /^\s*(executer run deployer|npm run deployer|npx .*vercel|vercel deploy)/m);
  });
});
