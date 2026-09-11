import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CHANGELOG, type ChangeKind, type Pousseur, type Release } from "./changelog";
import { comptesDuJournal, filtrerJournal } from "./changelog-filtre";

const TOUS_POUSSEURS: ReadonlySet<Pousseur> = new Set<Pousseur>(["Tony", "Pierre"]);
const TOUTES_NATURES: ReadonlySet<ChangeKind> = new Set<ChangeKind>(["ajout", "changement", "correctif"]);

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

describe("filtrerJournal — le tamis des personnes", () => {
  it("ne garde que les livraisons de qui est retenu", () => {
    const r = filtrerJournal(JOURNAL, { pousseurs: new Set(["Pierre"]), natures: TOUTES_NATURES });
    assert.deepEqual(r.map((x) => x.version), ["0.1.02"]);
  });

  it("garde tout le monde quand les deux sont retenus", () => {
    const r = filtrerJournal(JOURNAL, { pousseurs: TOUS_POUSSEURS, natures: TOUTES_NATURES });
    assert.equal(r.length, JOURNAL.length);
  });

  it("un seul clic suffit à ne voir qu'une personne", () => {
    // Le geste qu'on attend d'un filtre : pour ne voir que Pierre, on choisit
    // Pierre. L'inverse — éteindre Tony — demandait de désigner ce qu'on ne
    // veut pas, et c'est un détour de plus à chaque fois.
    const r = filtrerJournal(JOURNAL, { pousseurs: new Set(["Pierre"]), natures: new Set() });
    assert.deepEqual(r.map((x) => x.version), ["0.1.02"]);
  });
});

describe("filtrerJournal — le tamis des natures", () => {
  it("retire les entrées d'une autre nature sans toucher aux autres", () => {
    const r = filtrerJournal(JOURNAL, { pousseurs: TOUS_POUSSEURS, natures: new Set(["correctif"]) });
    assert.deepEqual(r.map((x) => x.version), ["0.1.03", "0.1.01"]);
    for (const x of r) {
      assert.deepEqual([...new Set(x.entries.map((e) => e.kind))], ["correctif"]);
    }
  });

  it("fait disparaître une livraison dont il ne reste rien", () => {
    // Le cas qui compte : garder sa carte donnerait une page de titres sans
    // contenu, et laisserait croire le filtre cassé plutôt qu'efficace.
    const r = filtrerJournal(JOURNAL, { pousseurs: TOUS_POUSSEURS, natures: new Set(["ajout"]) });
    assert.deepEqual(r.map((x) => x.version), ["0.1.03"], "0.1.02 et 0.1.01 n'ont aucun ajout");
  });

  it("ne modifie pas le journal d'origine", () => {
    // Les entrées sont recopiées, pas coupées en place : le journal est un
    // module partagé, et le filtrer ne doit rien lui retirer pour de bon.
    const avant = JOURNAL.map((r) => r.entries.length);
    filtrerJournal(JOURNAL, { pousseurs: TOUS_POUSSEURS, natures: new Set(["ajout"]) });
    assert.deepEqual(JOURNAL.map((r) => r.entries.length), avant);
  });
});

describe("filtrerJournal — les deux tamis ensemble", () => {
  it("demande les deux conditions à la fois", () => {
    const r = filtrerJournal(JOURNAL, { pousseurs: new Set(["Tony"]), natures: new Set(["changement"]) });
    assert.deepEqual(r.map((x) => x.version), ["0.1.01"], "seule une livraison de Tony porte un changement");
  });

  it("un ensemble vide ne restreint rien", () => {
    // L'état d'ouverture de l'écran : aucune pastille choisie, tout affiché.
    // Vu rouge avec l'ancienne règle, où le vide voulait dire « rien » et
    // laissait la page blanche tant qu'on n'avait rien cliqué.
    const rien = filtrerJournal(JOURNAL, { pousseurs: new Set(), natures: new Set() });
    assert.deepEqual(rien.map((x) => x.version), JOURNAL.map((x) => x.version));
    assert.deepEqual(rien.map((x) => x.entries.length), JOURNAL.map((x) => x.entries.length));
  });

  it("un seul axe choisi laisse l'autre entier", () => {
    const parNature = filtrerJournal(JOURNAL, { pousseurs: new Set(), natures: new Set(["correctif"]) });
    assert.deepEqual(parNature.map((x) => x.version), ["0.1.03", "0.1.01"], "les deux personnes restent");
    const parPersonne = filtrerJournal(JOURNAL, { pousseurs: new Set(["Tony"]), natures: new Set() });
    assert.deepEqual(parPersonne.map((x) => x.entries.length), [2, 2], "toutes les natures restent");
  });

  it("ne rend rien quand le croisement est vide", () => {
    // Reste possible : Pierre n'a aucun ajout dans ce journal. L'écran le dit
    // plutôt que d'afficher une page blanche sans explication.
    assert.deepEqual(filtrerJournal(JOURNAL, { pousseurs: new Set(["Pierre"]), natures: new Set(["ajout"]) }), []);
  });
});

describe("comptesDuJournal", () => {
  it("compte les entrées par nature et les livraisons par personne", () => {
    const c = comptesDuJournal(JOURNAL);
    assert.deepEqual(c.parNature, { ajout: 1, changement: 2, correctif: 2 });
    assert.deepEqual(c.parPousseur, { Tony: 2, Pierre: 1 });
  });

  it("compte le vrai journal sans rien perdre", () => {
    const c = comptesDuJournal(CHANGELOG);
    const entrees = CHANGELOG.reduce((n, r) => n + r.entries.length, 0);
    assert.equal(c.parNature.ajout + c.parNature.changement + c.parNature.correctif, entrees);
    assert.equal(c.parPousseur.Tony + c.parPousseur.Pierre, CHANGELOG.length);
  });
});
