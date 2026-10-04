import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { type EtatAvantDeploiement, refusDuDeploiement } from "@/lib/depot/deploiement";

/** Le dossier tel qu'il doit être pour servir : main, à jour, signé de Pierre. */
const PRET: EtatAvantDeploiement = {
  nonCommites: [],
  ecart: { enAvance: 0, enRetard: 0 },
  auteurDeTete: "42570219+Judikaelle@users.noreply.github.com\n",
};

describe("ce que `npm run deployer` vérifie avant de téléverser", () => {
  it("laisse partir le dossier qui est exactement main, signé de Pierre", () => {
    assert.deepEqual(refusDuDeploiement(PRET), []);
  });

  it("refuse un dossier qui porte autre chose que ses commits, et nomme les fichiers", () => {
    // `vercel deploy` téléverse le DOSSIER : une retouche jamais commitée
    // partait en production sans que main la porte ni que le hook l'ait vue.
    const refus = refusDuDeploiement({ ...PRET, nonCommites: [" M lib/nav/routes.ts", "?? brouillon.ts"] });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /lib\/nav\/routes\.ts/);
    assert.match(refus[0], /brouillon\.ts/);
  });

  it("refuse des commits que la poussée n'a pas encore vérifiés", () => {
    const refus = refusDuDeploiement({ ...PRET, ecart: { enAvance: 2, enRetard: 0 } });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /2 commits/);
    assert.match(refus[0], /pouss/);
  });

  it("refuse un dossier en retard sur main, qui retirerait de la production ce qu'on n'a pas tiré", () => {
    const refus = refusDuDeploiement({ ...PRET, ecart: { enAvance: 0, enRetard: 1 } });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /1 commit /);
    assert.match(refus[0], /tirer/i);
  });

  it("refuse quand l'écart avec origin/main n'a pas pu être lu", () => {
    assert.equal(refusDuDeploiement({ ...PRET, ecart: null }).length, 1);
  });

  it("refuse un commit de tête que Vercel ne relie pas au compte, même bon pour le dépôt", () => {
    // Le 19 septembre : un `git pull` a mis un commit de Tony en tête, et
    // `vercel deploy` a affiché « Building… » pendant une heure. Son adresse
    // est pourtant bien celle du dépôt — c'est le compte qui n'en admet qu'une.
    const refus = refusDuDeploiement({ ...PRET, auteurDeTete: "280018317+BiasedMonkey@users.noreply.github.com" });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /280018317+BiasedMonkey@users.noreply.github.com/);
  });

  it("lit l'adresse comme git la rend : casse et espaces n'y changent rien", () => {
    assert.deepEqual(refusDuDeploiement({ ...PRET, auteurDeTete: "  42570219+Judikaelle@users.noreply.github.com \n" }), []);
  });

  it("dit tout ce qui ne va pas d'un coup, plutôt qu'un refus à la fois", () => {
    const refus = refusDuDeploiement({
      nonCommites: ["?? note.md"],
      ecart: { enAvance: 1, enRetard: 3 },
      auteurDeTete: "280018317+BiasedMonkey@users.noreply.github.com",
    });
    assert.equal(refus.length, 4);
  });

  it("passe avant chaque `npm run deployer`, par le script que npm lance de lui-même", () => {
    // Un script npm se retire en trois secondes, et rien d'autre ne
    // vérifierait ce qui part en production.
    const { scripts } = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    assert.match(scripts.predeployer ?? "", /scripts\/verifier-deploiement\.ts/);
  });
});
