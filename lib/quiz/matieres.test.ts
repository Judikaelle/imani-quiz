import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { fr } from "@/lib/i18n/fr";
import { libelleDesMatieres, matieresEnTheme, slugsDeMatieres } from "@/lib/quiz/matieres";
import { matchesTheme } from "@/lib/quiz/queries";

const nom = (slug: string) => ({ "cg-histoire": "Histoire", "cg-sciences": "Sciences" })[slug];

describe("plusieurs matières dans une seule colonne", () => {
  it("lit une matière seule comme avant", () => {
    assert.deepEqual(slugsDeMatieres("cg-histoire"), ["cg-histoire"]);
  });

  it("lit une liste", () => {
    assert.deepEqual(slugsDeMatieres("cg-histoire,cg-sciences"), ["cg-histoire", "cg-sciences"]);
  });

  it("traite l'absence comme « toutes »", () => {
    assert.deepEqual(slugsDeMatieres(null), []);
    assert.deepEqual(slugsDeMatieres(""), []);
  });

  it("n'écrit pas deux fois la même matière", () => {
    assert.equal(matieresEnTheme(["cg-histoire", "cg-histoire", " "]), "cg-histoire");
  });

  it("rend null pour une liste vide — c'est ce que veut dire « toutes »", () => {
    assert.equal(matieresEnTheme([]), null);
  });
});

describe("le tri des questions suit la liste", () => {
  it("retient une question qui relève de l'une des matières", () => {
    assert.equal(matchesTheme(["cg-sciences"], "cg-histoire,cg-sciences"), true);
  });

  it("écarte une question qui ne relève d'aucune", () => {
    assert.equal(matchesTheme(["cg-sport"], "cg-histoire,cg-sciences"), false);
  });

  it("garde le comportement d'une matière seule", () => {
    assert.equal(matchesTheme(["cg-histoire"], "cg-histoire"), true);
    assert.equal(matchesTheme(["cg-histoire"], "cg-sciences"), false);
  });

  it("garde les agrégats, seuls ou mêlés à une matière", () => {
    assert.equal(matchesTheme(["cg-histoire"], "culture-generale"), true);
    assert.equal(matchesTheme(["autre"], "culture-generale,autre"), true);
  });
});

describe("le libellé du sélecteur", () => {
  it("dit « toutes » quand rien n'est coché", () => {
    assert.equal(libelleDesMatieres(null, nom, fr), "Toutes les matières");
  });

  it("nomme une matière, en nomme deux", () => {
    assert.equal(libelleDesMatieres("cg-histoire", nom, fr), "Histoire");
    assert.equal(libelleDesMatieres("cg-histoire,cg-sciences", nom, fr), "Histoire et Sciences");
  });

  it("compte au-delà de deux, faute de place", () => {
    assert.equal(libelleDesMatieres("a,b,c", nom, fr), "3 matières");
  });

  it("retombe sur le slug quand la matière n'a pas de nom connu", () => {
    assert.equal(libelleDesMatieres("cg-inconnu", nom, fr), "cg-inconnu");
  });

  it("se dit en anglais avec le dictionnaire anglais", () => {
    const en = dictionnaire("en");
    assert.equal(libelleDesMatieres(null, nom, en), "All subjects");
    assert.equal(libelleDesMatieres("cg-histoire,cg-sciences", nom, en), "Histoire and Sciences");
    assert.equal(libelleDesMatieres("a,b,c", nom, en), "3 subjects");
  });
});

describe("themeRecevable — la matière qu'envoie le navigateur", () => {
  // Audit du 1er décembre 2026 : stockée brute jusqu'à un mégaoctet, montrée
  // aux autres joueurs du salon, et redécoupée pour chacune des questions du corpus.
  it("garde une liste de matières ordinaire", async () => {
    const { themeRecevable } = await import("./matieres");
    assert.equal(themeRecevable("cg-histoire,cg-geographie"), "cg-histoire,cg-geographie");
    assert.equal(themeRecevable("culture-generale"), "culture-generale");
  });

  it("ramène à « toutes » ce qui n'est pas une chaîne, ou vide", async () => {
    const { themeRecevable } = await import("./matieres");
    for (const brut of [null, undefined, 42, ["cg-histoire"], "", " , "]) assert.equal(themeRecevable(brut), null, JSON.stringify(brut));
  });

  it("écarte un texte libre ou géant", async () => {
    const { themeRecevable } = await import("./matieres");
    assert.equal(themeRecevable("<b>Abonnez-vous</b> à ma chaîne"), null);
    assert.equal(themeRecevable("a".repeat(1_000_000)), null);
    const tres = Array.from({ length: 500 }, (_, k) => `cg-m${k}`).join(",");
    assert.ok((themeRecevable(tres) ?? "").length <= 2_000, "une liste de cinq cents matières est gardée entière");
  });
});
