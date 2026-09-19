import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { differences, lireChemin, poserChemin, remettre } from "@/lib/reveal/difference";
import { REGLAGE_DEFAUT, type ReglageReveal } from "@/lib/reveal/reglage";

const depart = (): ReglageReveal => structuredClone(REGLAGE_DEFAUT);

describe("ce qu'on a changé", () => {
  it("ne voit rien entre un profil et lui-même", () => {
    assert.deepEqual(differences(REGLAGE_DEFAUT, REGLAGE_DEFAUT), []);
  });

  it("nomme un temps changé, avec son avant et son après", () => {
    const apres = depart();
    apres.temps.question = 4000;
    const [d, ...reste] = differences(REGLAGE_DEFAUT, apres);
    assert.deepEqual(reste, [], "un seul réglage a bougé");
    assert.equal(d.chemin, "temps.question");
    assert.equal(d.nom, "l'énoncé");
    assert.equal(d.avant, `${REGLAGE_DEFAUT.temps.question} ms`);
    assert.equal(d.apres, "4000 ms");
  });

  it("nomme un temps par ce qu'il pose, et non par le récit qui l'emploie", () => {
    // Les temps étaient à deux étages : « le verdict du hardi » et « le
    // verdict des extrêmes » étaient le même moment de la scène, réglé à deux
    // endroits, et les onze autres récits n'avaient rien à régler du tout.
    const apres = depart();
    apres.temps.verdict = 1234;
    const [d] = differences(REGLAGE_DEFAUT, apres);
    assert.equal(d.chemin, "temps.verdict");
    assert.equal(d.nom, "le verdict");
  });

  it("dit à quel bloc appartient un placement", () => {
    // Sans le bloc, « décalage horizontal » apparaîtrait dix fois à l'identique.
    const apres = depart();
    apres.placements.enonce.dx = 12;
    const [d] = differences(REGLAGE_DEFAUT, apres);
    assert.equal(d.chemin, "placements.enonce.dx");
    assert.equal(d.ou, "l'énoncé");
    assert.equal(d.apres, "12 %");
  });

  it("distingue la durée d'une animation de sa courbe", () => {
    const apres = depart();
    apres.animations.pop.dureeMs = 40;
    apres.animations.pop.courbe = "linear";
    const vus = differences(REGLAGE_DEFAUT, apres);
    assert.deepEqual(vus.map((d) => d.chemin), ["animations.pop.dureeMs", "animations.pop.courbe"]);
    assert.equal(vus[0].ou, "le surgissement");
    assert.equal(vus[1].apres, "linear");
  });

  it("affiche un multiplicateur comme le curseur l'affiche", () => {
    const apres = depart();
    apres.apparence.enonceTexte = 1.25;
    const [d] = differences(REGLAGE_DEFAUT, apres);
    assert.equal(d.apres, "×1.25");
  });

  it("compte le catalogue des macarons pour une seule ligne", () => {
    // Un macaron ajouté donnerait sinon une dizaine de lignes pour un geste.
    const apres = depart();
    apres.macarons = [...apres.macarons, { ...apres.macarons[0], id: "neuf" }];
    const vus = differences(REGLAGE_DEFAUT, apres);
    assert.equal(vus.length, 1);
    assert.equal(vus[0].chemin, "macarons");
    assert.equal(vus[0].apres, String(apres.macarons.length));
  });

  it("voit tout ce qui a bougé, et rien d'autre", () => {
    const apres = depart();
    apres.temps.points = 1500;
    apres.rythmes.courseMs = 6000;
    apres.apparence.couleurMien = "#ff0000";
    apres.placements.tableau.echelle = 1.4;
    const chemins = differences(REGLAGE_DEFAUT, apres).map((d) => d.chemin);
    assert.deepEqual(chemins.sort(), [
      "apparence.couleurMien",
      "placements.tableau.echelle",
      "rythmes.courseMs",
      "temps.points",
    ]);
  });
});

describe("lire et poser un chemin", () => {
  it("lit à toutes les profondeurs", () => {
    assert.equal(lireChemin(REGLAGE_DEFAUT, "temps.question"), REGLAGE_DEFAUT.temps.question);
    assert.equal(lireChemin(REGLAGE_DEFAUT, "temps.verdict"), REGLAGE_DEFAUT.temps.verdict);
    assert.equal(lireChemin(REGLAGE_DEFAUT, "placements.enonce.dx"), 0);
    assert.equal(lireChemin(REGLAGE_DEFAUT, "nimporte.quoi"), undefined);
  });

  it("pose sans toucher à l'original", () => {
    // Le réglage est lu par React : le modifier sur place ne redessinerait
    // rien. La valeur d'avant est retenue AVANT l'appel — la relire après
    // passerait quand même si l'appel avait écrit dedans.
    const avant = REGLAGE_DEFAUT.placements.enonce.dx;
    const suite = poserChemin(REGLAGE_DEFAUT, "placements.enonce.dx", 999);
    assert.equal(suite.placements.enonce.dx, 999);
    assert.notEqual(suite.placements.enonce, REGLAGE_DEFAUT.placements.enonce, "l'étage n'a pas été recopié");
    assert.equal(REGLAGE_DEFAUT.placements.enonce.dx, avant);
  });

  it("laisse intact ce qui n'est pas sur le chemin", () => {
    const suite = poserChemin(REGLAGE_DEFAUT, "placements.enonce.dx", 30);
    assert.equal(suite.placements.enonce.dy, REGLAGE_DEFAUT.placements.enonce.dy);
    assert.equal(suite.placements.tableau.dx, REGLAGE_DEFAUT.placements.tableau.dx);
    assert.equal(suite.temps.question, REGLAGE_DEFAUT.temps.question);
  });

  it("remet une valeur sans défaire les autres", () => {
    const apres = poserChemin(poserChemin(depart(), "temps.question", 1000), "temps.points", 500);
    const remis = remettre(REGLAGE_DEFAUT, apres, "temps.question");
    assert.equal(remis.temps.question, REGLAGE_DEFAUT.temps.question);
    assert.equal(remis.temps.points, 500, "l'autre changement a été perdu");
  });
});
