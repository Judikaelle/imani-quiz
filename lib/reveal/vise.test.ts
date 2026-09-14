import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CleDeTemps } from "@/lib/duel/reveal-script";
import { REGLAGE_DEFAUT } from "@/lib/reveal/reglage";
import { blocVise, macaronVise, marque, memeCible, reglagePourBloc, tempsVise, type Vise } from "./vise";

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
    assert.equal(blocVise({ quoi: "stickers", cle: "frappeDebutMs" }), "enonce");
    assert.equal(blocVise({ quoi: "stickers", cle: "frappeFenetreMs" }), "enonce");
  });

  it("les stickers pour ce qui les annonce", () => {
    assert.equal(blocVise({ quoi: "stickers", cle: "fenetreMs" }), "stickers");
    assert.equal(blocVise({ quoi: "temps", cle: "dernierAppel" }), "stickers");
  });

  it("le décompte pour les décomptes, quel que soit le scénario", () => {
    // Trois scénarios ont leur propre temps de décompte : les trois doivent
    // désigner le même bloc, sinon régler « le pari perdu » ne montrerait
    // rien alors que le déroulé ordinaire, si.
    //
    // Le panneau du décompte et non le tableau : ces temps font courir
    // l'addition, et le tableau la suit. Désigner ce qui suit plutôt que ce
    // qui mène envoyait chercher le réglage du mauvais côté.
    assert.equal(blocVise({ quoi: "temps", cle: "points" }), "decompte");
    assert.equal(blocVise({ quoi: "temps", cle: "pariPerdu.points" }), "decompte");
    assert.equal(blocVise({ quoi: "temps", cle: "extremes.points" }), "decompte");
  });

  it("les colonnes pour tout ce qui dévoile un joueur", () => {
    for (const cle of ["revelation", "pariPerdu.miseDuHardi", "pariPerdu.verdict", "extremes.secondeMise"] as CleDeTemps[]) {
      assert.equal(blocVise({ quoi: "temps", cle }), "colonnes", `${cle} devrait désigner les colonnes`);
    }
  });

  it("désigne la course des temps et la courbe", () => {
    // Elles n'avaient pas de bloc tant que le banc dessinait sa propre scène
    // réduite. Le vrai projecteur les affiche, et elles se règlent comme le
    // reste — les deux courbes étant le même graphique à l'écran.
    assert.equal(blocVise({ quoi: "temps", cle: "frise" }), "frise");
    assert.equal(blocVise({ quoi: "temps", cle: "courbe" }), "courbe");
    assert.equal(blocVise({ quoi: "temps", cle: "courbeDepassement" }), "courbe");
  });

  it("rien pour ce qui ne désigne aucun bloc", () => {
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

describe("reglagePourBloc — de l'élément vers son réglage", () => {
  it("rend le temps que le scénario affiché emploie vraiment", () => {
    // « Le pari perdu » a son propre décompte : désigner le décompte
    // générique enverrait vers un curseur qui ne change rien à ce qu'on
    // regarde.
    const pariPerdu: CleDeTemps[] = ["question", "pariPerdu.miseDuHardi", "pariPerdu.verdict", "pariPerdu.points"];
    assert.deepEqual(reglagePourBloc("decompte", pariPerdu), { quoi: "temps", cle: "pariPerdu.points" });
    const ordinaire: CleDeTemps[] = ["question", "revelation", "points"];
    assert.deepEqual(reglagePourBloc("decompte", ordinaire), { quoi: "temps", cle: "points" });
  });

  it("rend l'énoncé pour l'énoncé, les colonnes pour les colonnes", () => {
    const cles: CleDeTemps[] = ["question", "revelation", "points"];
    assert.deepEqual(reglagePourBloc("enonce", cles), { quoi: "temps", cle: "question" });
    assert.deepEqual(reglagePourBloc("colonnes", cles), { quoi: "temps", cle: "revelation" });
  });

  it("retombe sur la fenêtre du sticker quand le scénario n'a pas d'annonce", () => {
    // « Dernière question ! » n'existe que sur la dernière : partout ailleurs
    // le sticker n'a pas de temps à lui, mais sa durée d'affichage vaut
    // toujours quelque chose.
    assert.deepEqual(reglagePourBloc("stickers", ["question", "points"]), { quoi: "stickers", cle: "fenetreMs" });
    assert.deepEqual(reglagePourBloc("stickers", ["dernierAppel", "question"]), { quoi: "temps", cle: "dernierAppel" });
  });

  it("rend null quand aucun réglage du scénario ne touche ce bloc", () => {
    assert.equal(reglagePourBloc("decompte", ["question"]), null);
  });

  it("boucle avec blocVise : ce qu'il désigne le redésigne", () => {
    // Les deux sens doivent se répondre, sinon survoler un curseur allumerait
    // un bloc qui, survolé, renverrait vers un autre curseur.
    const cles: CleDeTemps[] = ["question", "revelation", "points", "frise"];
    for (const bloc of ["enonce", "colonnes", "decompte"] as const) {
      const v = reglagePourBloc(bloc, cles);
      assert.equal(blocVise(v), bloc, `${bloc} ne boucle pas`);
    }
  });
});

describe("memeCible", () => {
  it("reconnaît deux désignations du même réglage", () => {
    assert.equal(memeCible({ quoi: "temps", cle: "points" }, { quoi: "temps", cle: "points" }), true);
    assert.equal(memeCible({ quoi: "temps", cle: "points" }, { quoi: "temps", cle: "question" }), false);
    assert.equal(memeCible({ quoi: "stickers", cle: "fenetreMs" }, { quoi: "temps", cle: "points" }), false);
    assert.equal(memeCible({ quoi: "macaron", id: "serie" }, { quoi: "macaron", id: "serie" }), true);
    assert.equal(memeCible(null, { quoi: "temps", cle: "points" }), false);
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
