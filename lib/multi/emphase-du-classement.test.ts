import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Course, type Evenement } from "./course-au-classement";
import { BOND_MS, emphaseDe, emphaseDuReclassement, ECLAT_DE_TETE_MS } from "./emphase-du-classement";

/** Une course réduite à ses événements : c'est tout ce que l'emphase lit. */
function course(evenements: Evenement[]): Course {
  return { vagues: [], evenements, duree: 10_000, ralenti: null, ordreAvant: [], bornes: { bas: 0, haut: 10 }, bataille: null };
}

const RIEN = { tete: 0, monte: 0, recule: 0, egal: 0 };
const niveaux = (e: ReturnType<typeof emphaseDe>) => ({ tete: e.tete, monte: e.monte, recule: e.recule, egal: e.egal });

describe("l'emphase du classement", () => {
  it("rien ne s'allume avant l'événement : rien ne s'y devine", () => {
    const c = course([{ t: 2_000, type: "tete", qui: "lea", reprend: false }]);
    const e = emphaseDe(c, 1_990, "lea");
    assert.deepEqual(niveaux(e), RIEN);
    assert.equal(e.reflet, null, "pas de reflet");
    assert.equal(e.couronne, 1, "la couronne n'a pas bougé");
  });

  it("qui prend la tête s'allume d'or, et le reflet la balaie", () => {
    const c = course([{ t: 2_000, type: "tete", qui: "lea", reprend: false }]);
    const e = emphaseDe(c, 2_200, "lea");
    assert.ok(e.tete > 0.8, `or : ${e.tete}`);
    assert.notEqual(e.reflet, null);
    assert.ok(e.couronne > 1, "la couronne grossit en arrivant");
  });

  it("l'or s'éteint après son temps", () => {
    const c = course([{ t: 2_000, type: "tete", qui: "lea", reprend: false }]);
    assert.deepEqual(niveaux(emphaseDe(c, 2_000 + ECLAT_DE_TETE_MS + 1, "lea")), RIEN);
  });

  it("quand quelqu'un double, sa ligne s'allume de vert et celle d'en face recule de rouge, en tremblant", () => {
    const c = course([{ t: 1_000, type: "depasse", qui: "sami", sur: "ines", recule: false }]);
    const sami = emphaseDe(c, 1_150, "sami");
    const ines = emphaseDe(c, 1_150, "ines");
    assert.ok(sami.monte > 0.5 && sami.recule === 0, "sami monte");
    assert.ok(ines.recule > 0.5 && ines.monte === 0, "ines recule");
    assert.notEqual(ines.secousse, 0, "ines tremble");
    assert.equal(sami.secousse, 0, "sami ne tremble pas");
  });

  it("une égalité allume les deux lignes, de la même lumière", () => {
    const c = course([{ t: 500, type: "egalite", qui: "malo", sur: "jade", recule: false }]);
    assert.ok(emphaseDe(c, 650, "malo").egal > 0.5);
    assert.ok(emphaseDe(c, 650, "jade").egal > 0.5);
  });

  it("à égalité en tête, l'or se partage", () => {
    const c = course([{ t: 500, type: "egaliteTete", qui: ["malo", "jade"] }]);
    assert.ok(emphaseDe(c, 700, "malo").tete > 0.5 && emphaseDe(c, 700, "jade").tete > 0.5);
  });

  it("qui n'est pas dans l'événement reste éteint", () => {
    const c = course([
      { t: 1_000, type: "depasse", qui: "sami", sur: "ines", recule: false },
      { t: 1_000, type: "tete", qui: "sami", reprend: false },
    ]);
    assert.deepEqual(niveaux(emphaseDe(c, 1_200, "tony")), RIEN);
  });
});

describe("les grands bonds du reclassement", () => {
  it("deux places ou plus : vert qui remonte, rouge qui dégringole", () => {
    assert.ok(emphaseDuReclassement(3, 300).monte > 0.5);
    assert.ok(emphaseDuReclassement(-2, 300).recule > 0.5);
  });

  it("une place ne se fête pas, et rien avant le reclassement ni après sa lueur", () => {
    assert.deepEqual(emphaseDuReclassement(1, 300), { monte: 0, recule: 0 });
    assert.deepEqual(emphaseDuReclassement(-1, 300), { monte: 0, recule: 0 });
    assert.deepEqual(emphaseDuReclassement(3, -10), { monte: 0, recule: 0 });
    assert.deepEqual(emphaseDuReclassement(3, BOND_MS + 1), { monte: 0, recule: 0 });
  });
});
