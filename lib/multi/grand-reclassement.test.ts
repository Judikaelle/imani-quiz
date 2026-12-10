import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  APRES_LES_ARRIVEES_MS,
  finDesArrivees,
  GRAND_RECLASSEMENT_MS,
  LEVEE_MS,
  mouvementsDuReclassement,
  nouveauMeneur,
} from "./grand-reclassement";
import { friseDe } from "./reveal";

const NOMS = ["tony", "lea", "sami", "ines", "malo", "jade", "noe", "zoe"];

describe("le grand reclassement", () => {
  it("chacun va de sa place d'avant à celle d'après ; qui monte, qui descend, qui reste", () => {
    const m = mouvementsDuReclassement(["tony", "lea", "sami"], ["sami", "tony", "lea"]);
    const par = Object.fromEntries(m.map((x) => [x.username, x]));
    assert.deepEqual([par.sami.de, par.sami.vers, par.sami.courbe], [2, 0, "monte"]);
    assert.deepEqual([par.tony.de, par.tony.vers, par.tony.courbe], [0, 1, "descend"]);
    const reste = mouvementsDuReclassement(["a", "b"], ["a", "b"]);
    assert.ok(reste.every((x) => x.courbe === "reste" && x.duree === 0), "rien ne bouge quand l'ordre ne change pas");
  });

  it("personne ne part avant que toutes les lignes ne soient soulevées, et de haut en bas", () => {
    const m = mouvementsDuReclassement(NOMS, [...NOMS].reverse());
    for (const x of m) assert.ok(x.depart >= LEVEE_MS, x.username);
    const parArrivee = [...m].sort((a, b) => a.vers - b.vers);
    for (let k = 1; k < parArrivee.length; k++) assert.ok(parArrivee[k].depart > parArrivee[k - 1].depart);
  });

  it("un grand bond voyage plus longtemps qu'un petit", () => {
    const m = mouvementsDuReclassement(NOMS, ["zoe", "tony", "lea", "sami", "ines", "malo", "jade", "noe"]);
    const zoe = m.find((x) => x.username === "zoe")!;
    const tony = m.find((x) => x.username === "tony")!;
    assert.ok(zoe.duree > tony.duree);
  });

  it("à huit, même tout à l'envers, tout est posé et les effets finis dans le temps que la frise lui garde", () => {
    const m = mouvementsDuReclassement(NOMS, [...NOMS].reverse());
    assert.ok(finDesArrivees(m) + APRES_LES_ARRIVEES_MS <= GRAND_RECLASSEMENT_MS, `${finDesArrivees(m)} + ${APRES_LES_ARRIVEES_MS}`);
  });

  it("un nouveau meneur, seulement quand la tête change", () => {
    assert.equal(nouveauMeneur(["tony", "lea"], ["lea", "tony"]), "lea");
    assert.equal(nouveauMeneur(["tony", "lea"], ["tony", "lea"]), null);
  });

  it("la frise de l'Arène lui garde son temps après le calcul des points ; les autres formats, non", () => {
    const h = { vedettes: [], surEnonce: null, troupeau: null };
    const arene = friseDe(h, 6, "arene", 3_000, 9_000);
    assert.ok(arene.fin - arene.reclassement >= GRAND_RECLASSEMENT_MS, "l'Arène attend la fin du grand reclassement");
    const urnes = friseDe(h, 6, "urnes", 3_000, 9_000);
    assert.ok(urnes.fin - urnes.reclassement < GRAND_RECLASSEMENT_MS, "les urnes gardent leur rythme");
  });
});
