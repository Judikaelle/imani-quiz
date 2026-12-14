import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CHANGELOG, type ChangeKind, type Pousseur, type Release } from "./changelog";
import { comptesDuJournal, filtrerJournal } from "./changelog-filtre";


const livraison = (version: string, pousseur: Pousseur, natures: ChangeKind[]): Release => ({
  version,
  date: `2026-09-${version.split(".")[2].padStart(2, "0")}`,
  pousseur,
  title: `Livraison ${version}`,
  entries: natures.map((kind, i) => ({ kind, text: `Une entrée ${kind} numéro ${i} assez longue` })),
});

const JOURNAL: Release[] = [
  livraison("0.1.03", "Tony", ["ajout", "correctif"]),
  livraison("0.1.02", "Pierre", ["changement"]),
  livraison("0.1.01", "Tony", ["changement", "correctif"]),
];

describe("filtrerJournal — le tamis des natures", () => {
  it("retire les entrées d'une autre nature sans toucher aux autres", () => {
    const r = filtrerJournal(JOURNAL, { natures: new Set(["correctif"]) });
    assert.deepEqual(r.map((x) => x.version), ["0.1.03", "0.1.01"]);
    for (const x of r) {
      assert.deepEqual([...new Set(x.entries.map((e) => e.kind))], ["correctif"]);
    }
  });

  it("fait disparaître une livraison dont il ne reste rien", () => {
    // Le cas qui compte : garder sa carte donnerait une page de titres sans
    // contenu, et laisserait croire le filtre cassé plutôt qu'efficace.
    const r = filtrerJournal(JOURNAL, { natures: new Set(["ajout"]) });
    assert.deepEqual(r.map((x) => x.version), ["0.1.03"], "0.1.02 et 0.1.01 n'ont aucun ajout");
  });

  it("ne modifie pas le journal d'origine", () => {
    // Les entrées sont recopiées, pas coupées en place : le journal est un
    // module partagé, et le filtrer ne doit rien lui retirer pour de bon.
    const avant = JOURNAL.map((r) => r.entries.length);
    filtrerJournal(JOURNAL, { natures: new Set(["ajout"]) });
    assert.deepEqual(JOURNAL.map((r) => r.entries.length), avant);
  });
});

describe("filtrerJournal — sans choix", () => {
  it("un ensemble vide ne restreint rien", () => {
    // L'état d'ouverture de l'écran : aucune pastille choisie, tout affiché.
    const rien = filtrerJournal(JOURNAL, { natures: new Set() });
    assert.deepEqual(rien.map((x) => x.version), JOURNAL.map((x) => x.version));
    assert.deepEqual(rien.map((x) => x.entries.length), JOURNAL.map((x) => x.entries.length));
  });
});

describe("comptesDuJournal", () => {
  it("compte les entrées par nature", () => {
    const c = comptesDuJournal(JOURNAL);
    assert.deepEqual(c.parNature, { ajout: 1, changement: 2, correctif: 2 });
  });

  it("compte le vrai journal sans rien perdre", () => {
    const c = comptesDuJournal(CHANGELOG);
    const entrees = CHANGELOG.reduce((n, r) => n + r.entries.length, 0);
    assert.equal(c.parNature.ajout + c.parNature.changement + c.parNature.correctif, entrees);
  });
});
