import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CHAMPS_DU_BLOC, tempsDuBloc } from "@/lib/reveal/reglages-du-bloc";
import { BLOCS_REGLABLES, NOMS_DANIMATION, REGLAGE_DEFAUT } from "@/lib/reveal/reglage";
import type { CleDeTemps } from "@/lib/duel/reveal-script";

/**
 * Ce que le panneau d'un bloc va proposer.
 *
 * La correspondance est écrite à la main — c'est une décision, pas un calcul —
 * donc elle dérive : on ajoute une teinte à l'apparence et personne ne pense à
 * la rattacher au bloc qu'elle peint. Le symptôme est muet : un réglage
 * simplement absent du panneau, qu'on cherche sans le trouver.
 */
describe("les réglages d'un bloc", () => {
  it("couvrent les quatre blocs de la scène", () => {
    assert.deepEqual(Object.keys(CHAMPS_DU_BLOC).sort(), [...BLOCS_REGLABLES].sort());
  });

  it("ne nomment que des réglages qui existent", () => {
    for (const [bloc, champs] of Object.entries(CHAMPS_DU_BLOC)) {
      for (const cle of [...champs.tailles, ...champs.couleurs]) {
        assert.ok(cle in REGLAGE_DEFAUT.apparence, `${bloc} : apparence.${cle} n'existe pas`);
      }
      for (const cle of champs.cartons) {
        assert.ok(cle in REGLAGE_DEFAUT.cartons, `${bloc} : cartons.${cle} n'existe pas`);
      }
      for (const nom of champs.animations) {
        assert.ok(NOMS_DANIMATION.includes(nom), `${bloc} : l'animation « ${nom} » n'existe pas`);
      }
    }
  });

  it("séparent les tailles des couleurs", () => {
    // Les deux se règlent autrement — un curseur, un champ libre — et une
    // teinte glissée dans les tailles donnerait un curseur sur du texte.
    for (const [bloc, champs] of Object.entries(CHAMPS_DU_BLOC)) {
      for (const cle of champs.tailles) {
        assert.equal(typeof REGLAGE_DEFAUT.apparence[cle], "number", `${bloc} : ${cle} n'est pas un nombre`);
      }
      for (const cle of champs.couleurs) {
        assert.equal(typeof REGLAGE_DEFAUT.apparence[cle], "string", `${bloc} : ${cle} n'est pas une couleur`);
      }
    }
  });

  it("donnent une phrase et un nom à chaque bloc", () => {
    for (const [bloc, champs] of Object.entries(CHAMPS_DU_BLOC)) {
      assert.ok(champs.nom.trim().length > 0, `${bloc} sans nom`);
      assert.ok(champs.quoi.trim().length > 8, `${bloc} sans description`);
    }
  });
});

describe("les temps d'un bloc", () => {
  const cles = (...c: CleDeTemps[]) => c;

  it("ne retiennent du scénario que ce qui touche le bloc", () => {
    const scenario = cles("question", "revelation", "points", "frise");
    assert.deepEqual(tempsDuBloc("enonce", scenario), ["question"]);
    assert.deepEqual(tempsDuBloc("colonnes", scenario), ["revelation"]);
    assert.deepEqual(tempsDuBloc("tableau", scenario), ["points"]);
    // La frise n'a pas de bloc sur cette scène : elle ne suit personne.
    assert.deepEqual(tempsDuBloc("carton", scenario), []);
  });

  it("suivent le scénario affiché, et non une liste générique", () => {
    // « Le pari perdu » a son propre décompte : c'est celui-là qu'il faut
    // proposer, sinon on tourne un curseur sans que rien ne bouge.
    const pariPerdu = cles("question", "pariPerdu.miseDuHardi", "pariPerdu.verdict", "pariPerdu.points");
    assert.deepEqual(tempsDuBloc("tableau", pariPerdu), ["pariPerdu.points"]);
    assert.deepEqual(tempsDuBloc("colonnes", pariPerdu), ["pariPerdu.miseDuHardi", "pariPerdu.verdict"]);
  });

  it("ne rendent jamais deux fois le même temps", () => {
    const repete = cles("revelation", "revelation", "revelation");
    assert.deepEqual(tempsDuBloc("colonnes", repete), ["revelation"]);
  });
});
