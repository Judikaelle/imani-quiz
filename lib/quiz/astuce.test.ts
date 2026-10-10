import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { morceauxDAstuce } from "./astuce";

const forts = (texte: string) => morceauxDAstuce(texte).filter((m) => m.fort).map((m) => m.texte);

describe("morceauxDAstuce — le crochet d'une astuce, mis en valeur", () => {
  it("met en valeur les capitales qui font le crochet, dans un mot ou seules", () => {
    assert.deepEqual(forts("SATURne est SATURée de lunes."), ["SATUR", "SATUR"]);
    assert.deepEqual(forts("Griffith a laissé sa GRIFFE sur le montage."), ["GRIFFE"]);
    assert.deepEqual(forts("BES se cache dans « béBÉS »."), ["BES", "BÉS"]);
    assert.deepEqual(forts("Pense « CAH-SOH-TOA » (casse-toi !)."), ["CAH", "SOH", "TOA"]);
  });

  it("laisse les sigles, les chiffres romains et les formules", () => {
    assert.deepEqual(forts("Bill Russell : 11 titres NBA."), []);
    assert.deepEqual(forts("Le D d'ADN, c'est celui du Désoxyribose."), []);
    assert.deepEqual(forts("Louis XIV, au XVIIe siècle."), []);
    assert.deepEqual(forts("H2O : deux hydrogènes, un oxygène. Le BI de NaHCO₃."), ["BI"]);
  });

  it("rend tout le texte, dans l'ordre, sans rien perdre ni doubler", () => {
    for (const texte of ["SATURne est SATURée de lunes.", "Pas de crochet ici.", "", "RATIO", "ADN et ARN"]) {
      assert.equal(
        morceauxDAstuce(texte)
          .map((m) => m.texte)
          .join(""),
        texte,
      );
    }
    assert.deepEqual(morceauxDAstuce("Pas de crochet ici."), [{ texte: "Pas de crochet ici.", fort: false }]);
  });
});
