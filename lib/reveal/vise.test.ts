import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CleDeTemps } from "@/lib/duel/reveal-script";
import { REGLAGE_DEFAUT } from "@/lib/reveal/reglage";
import { blocVise, macaronVise, marque, tempsVise, type Vise } from "./vise";

/** Les clés que le profil déclare, à plat — celles que le scénario peut poser sur un temps. */
function toutesLesCles(): CleDeTemps[] {
  const t = REGLAGE_DEFAUT.temps;
  const plates = Object.keys(t).filter((k) => typeof (t as unknown as Record<string, unknown>)[k] === "number");
  const pariPerdu = Object.keys(t.pariPerdu).map((k) => `pariPerdu.${k}`);
  const extremes = Object.keys(t.extremes).map((k) => `extremes.${k}`);
  return [...plates, ...pariPerdu, ...extremes] as CleDeTemps[];
}

describe("blocVise — ce qu'un réglage désigne sur la scène", () => {
  it("l'énoncé pour ce qui l'écrit", () => {
    assert.equal(blocVise({ quoi: "temps", cle: "question" }), "enonce");
    assert.equal(blocVise({ quoi: "carton", cle: "frappeDebutMs" }), "enonce");
    assert.equal(blocVise({ quoi: "carton", cle: "frappeFenetreMs" }), "enonce");
  });

  it("le carton pour ce qui l'annonce", () => {
    assert.equal(blocVise({ quoi: "carton", cle: "fenetreMs" }), "carton");
    assert.equal(blocVise({ quoi: "temps", cle: "dernierAppel" }), "carton");
  });

  it("le tableau pour les décomptes, quel que soit le scénario", () => {
    // Trois scénarios ont leur propre temps de décompte : les trois doivent
    // désigner le même bloc, sinon régler « le pari perdu » ne montrerait
    // rien alors que le déroulé ordinaire, si.
    assert.equal(blocVise({ quoi: "temps", cle: "points" }), "tableau");
    assert.equal(blocVise({ quoi: "temps", cle: "pariPerdu.points" }), "tableau");
    assert.equal(blocVise({ quoi: "temps", cle: "extremes.points" }), "tableau");
  });

  it("les colonnes pour tout ce qui dévoile un joueur", () => {
    for (const cle of ["revelation", "pariPerdu.miseDuHardi", "pariPerdu.verdict", "extremes.secondeMise"] as CleDeTemps[]) {
      assert.equal(blocVise({ quoi: "temps", cle }), "colonnes", `${cle} devrait désigner les colonnes`);
    }
  });

  it("rien pour ce qui n'a pas de bloc sur cette scène", () => {
    // La frise et les courbes ne sont pas dessinées ici : elles restent
    // surlignées dans la piste, et c'est assumé.
    assert.equal(blocVise({ quoi: "temps", cle: "frise" }), null);
    assert.equal(blocVise({ quoi: "temps", cle: "courbe" }), null);
    assert.equal(blocVise({ quoi: "macaron", id: "serie" }), null);
    assert.equal(blocVise(null), null);
  });

  it("aucune clé du profil ne fait tomber la correspondance", () => {
    // Le vrai risque : un temps ajouté au profil, oublié ici, et un curseur
    // qui ne désigne jamais rien sans que personne ne le remarque.
    for (const cle of toutesLesCles()) {
      assert.doesNotThrow(() => blocVise({ quoi: "temps", cle }), `${cle} casse la correspondance`);
    }
  });
});

describe("tempsVise et macaronVise", () => {
  it("ne reconnaissent que leur propre cible", () => {
    const surTemps: Vise = { quoi: "temps", cle: "points" };
    assert.equal(tempsVise(surTemps, "points"), true);
    assert.equal(tempsVise(surTemps, "question"), false);
    assert.equal(macaronVise(surTemps, "serie"), false);

    const surMacaron: Vise = { quoi: "macaron", id: "serie" };
    assert.equal(macaronVise(surMacaron, "serie"), true);
    assert.equal(macaronVise(surMacaron, "buzzer"), false);
    assert.equal(tempsVise(surMacaron, "points"), false);
  });

  it("ne reconnaissent rien quand rien n'est survolé", () => {
    assert.equal(tempsVise(null, "points"), false);
    assert.equal(macaronVise(null, "serie"), false);
  });
});

describe("marque", () => {
  it("rend une classe précédée d'une espace, ou rien", () => {
    // Concaténée dans un `className` : sans l'espace, elle se collerait à la
    // classe précédente et aucune des deux ne s'appliquerait.
    assert.equal(marque(true), " banc-vise");
    assert.equal(marque(false), "");
    assert.equal(marque(true, "banc-vise-temps"), " banc-vise-temps");
  });
});
