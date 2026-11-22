import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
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
const RACINE = join(import.meta.dirname, "..", "..");
const HOOK = readFileSync(join(RACINE, ".githooks", "pre-push"), "utf8");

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
  // Ce que les étapes suivantes lisent est le disque ; ce qui part, les
  // commits. Sans elle, un fichier oublié dans `git add` passait au vert.
  ["l'arbre de travail", /git status --porcelain/],
  // Un jeu ouvert fait figer les parcours Firefox : refus immédiat, plutôt
  // qu'au bout de vingt minutes (lib/depot/jeu-en-cours.ts).
  ["l'absence de jeu en cours", /run jeu\b/],
  ["l'identité des commits", /run identite/],
  ["le lint", /run lint/],
  ["les tests unitaires", /executer test/],
  ["la construction et le typage", /run build/],
  // `e2e:porte` et non `e2e` : voir PORTE dans playwright.config.ts.
  ["les parcours de bout en bout, sous la porte", /run e2e:porte\b/],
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

describe("la porte des parcours", () => {
  const PAQUET = JSON.parse(readFileSync(join(RACINE, "package.json"), "utf8")) as { scripts: Record<string, string> };
  const CONFIG = readFileSync(join(RACINE, "playwright.config.ts"), "utf8");

  it("pose PORTE, que la configuration lit", () => {
    assert.match(PAQUET.scripts["e2e:porte"] ?? "", /\bPORTE=1 playwright test\b/);
    assert.match(CONFIG, /const PORTE = !!process\.env\.PORTE;/);
  });

  it("refuse un serveur déjà levé au lieu de jouer contre lui", () => {
    // Le hook validait sinon la poussée sur le code de quelqu'un d'autre :
    // celui d'un agent dans son propre arbre, ou une construction d'hier.
    assert.match(CONFIG, /reuseExistingServer: !PORTE,/);
  });

  it("refuse un .only, et s'arrête avant d'avoir tout attendu", () => {
    assert.match(CONFIG, /forbidOnly: PORTE,/);
    assert.match(CONFIG, /maxFailures: PORTE \? \d+ : 0,/);
    assert.match(CONFIG, /actionTimeout: [\d_]+,/);
  });

  it("aucun parcours ne garde de .only", () => {
    // Un `.only` commité réduisait la porte à un parcours, affiché en vert.
    // `forbidOnly` le refuse sous la porte ; ce test le dit dès `npm test`.
    const dossier = join(RACINE, "e2e");
    const fautifs = readdirSync(dossier)
      .filter((nom) => nom.endsWith(".ts"))
      .flatMap((nom) =>
        readFileSync(join(dossier, nom), "utf8")
          .split("\n")
          .flatMap((ligne, i) => (/\b(test|describe)(\.\w+)*\.only\(/.test(ligne) ? [`e2e/${nom}:${i + 1}`] : [])),
      );
    assert.deepEqual(fautifs, []);
  });

  it("reprend la construction du hook au lieu d'en refaire une", () => {
    // Hors de la porte, il construit par `npm run build`, qui passe par
    // `prebuild` : voir lib/depot/types-de-dev.test.ts.
    assert.match(PAQUET.scripts["e2e:serveur"] ?? "", /^\(test -n "\$PORTE" \|\| npm run build\) && next start\b/);
  });
});
