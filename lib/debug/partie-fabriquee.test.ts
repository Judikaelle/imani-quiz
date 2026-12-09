import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { comptesDe, formeDe } from "@/lib/multi/arene";
import { partieFabriquee, REGLAGES_PAR_DEFAUT, type ReglagesDeLaPartie } from "./partie-fabriquee";

const fabriquer = (r: Partial<ReglagesDeLaPartie>) => partieFabriquee({ ...REGLAGES_PAR_DEFAUT, ...r }, "tony");

describe("une partie fabriquée pour le debug de l'Arène", () => {
  it("la question montrée a la forme de table qu'on a choisie, comme l'Arène la lit", () => {
    const attendu = [
      ["carton", "juste", "carton"],
      ["hecatombe", "faux", "hecatombe"],
      ["contre-tous", "faux", "contre-tous"],
      ["contre-tous", "juste", "contre-tous"],
      ["mouton-noir", "juste", "mouton-noir"],
    ] as const;
    for (const [situation, moi, forme] of attendu) {
      const { recap, etat } = fabriquer({ situation, moi, joueurs: 6, index: 1 });
      const ligne = recap[1];
      const joueurs = etat.joueurs.map((j) => j.username);
      assert.equal(formeDe(comptesDe(ligne, joueurs)), forme, `${situation}, moi ${moi}`);
    }
  });

  it("de 2 à 8 joueurs, moi compris, et sans réponse de ma part quand je me tais", () => {
    for (let n = 2; n <= 8; n++) assert.equal(fabriquer({ joueurs: n }).etat.joueurs.length, n);
    const { recap } = fabriquer({ moi: "silence", index: 0 });
    assert.equal(recap[0].reponses.tony, undefined);
  });

  it("les points sont ceux du vrai barème : le cumul de la dernière question est le classement", () => {
    const { recap, classement } = fabriquer({ index: 2, finale: true });
    const derniere = recap[recap.length - 1];
    for (const l of classement) assert.equal(derniere.cumul[l.username], l.points, l.username);
    assert.equal(recap.length, 3, "la finale est la dernière question");
  });

  it("le projecteur s'ouvre sur la question choisie, et c'est moi qui le mène", () => {
    const { etat } = fabriquer({ index: 1 });
    assert.equal(etat.revealIndex, 1);
    assert.equal(etat.meneur, "tony");
    assert.ok(etat.totalQuestions > 2, "pas la dernière : une question suit");
  });

  it("mises basses : à la question montrée, toute la table hésite, sauf moi", () => {
    const { recap } = fabriquer({ misesDesAutres: "basses", maMise: "certain", index: 1, joueurs: 8 });
    for (const [u, r] of Object.entries(recap[1].reponses)) {
      if (u === "tony") assert.equal(r!.confidence, "certain");
      else assert.ok(r!.confidence === "low" || r!.confidence === "unsure", `${u} : ${r!.confidence}`);
    }
  });
});
