import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { questionSurvolee } from "@/components/quiz/duel-chart";
import { echelleDuGraphe } from "./echelle";

describe("l'échelle du graphe des scores", () => {
  it("colle au score au lieu de le survoler", () => {
    // Le vrai cas : cent six points montaient à cent cinquante, et les deux
    // courbes se tassaient dans le tiers bas du cadre.
    const { maxY } = echelleDuGraphe(106);
    assert.ok(maxY >= 106, "l'échelle doit contenir le score");
    assert.ok(maxY <= 106 * 1.25, `échelle trop haute : ${maxY} pour 106`);
  });

  it("garde une grille lisible, quel que soit le score", () => {
    for (const sommet of [4, 12, 37, 58, 106, 240, 613, 1_450]) {
      const { maxY, pas } = echelleDuGraphe(sommet);
      assert.ok(maxY >= sommet, `${sommet} déborde de son échelle`);
      const lignes = maxY / pas;
      assert.ok(Number.isInteger(lignes), `${sommet} : la grille ne tombe pas juste`);
      assert.ok(lignes >= 1 && lignes <= 6, `${sommet} : ${lignes} lignes de grille`);
    }
  });

  it("ne choisit que des pas qu'on compte de tête", () => {
    // 30 ou 40 obligent à calculer pour lire une ligne ; 25 ou 50, non.
    for (let sommet = 1; sommet <= 1_200; sommet++) {
      const { pas } = echelleDuGraphe(sommet);
      assert.ok([5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].includes(pas), `pas inattendu : ${pas}`);
    }
  });

  it("tient debout sur une partie qui n'a pas commencé", () => {
    const { maxY, pas } = echelleDuGraphe(0);
    assert.ok(maxY > 0 && pas > 0);
  });
});

describe("la question désignée au survol", () => {
  it("s'aimante sur la plus proche", () => {
    // La fraction est la position du pointeur dans la zone tracée, de 0 à 1.
    assert.equal(questionSurvolee(0.5, 10, 10), 5);
    assert.equal(questionSurvolee(0.54, 10, 10), 5, "juste après le cinquième point");
    assert.equal(questionSurvolee(0.56, 10, 10), 6, "juste avant le sixième");
  });

  it("ne désigne jamais une question qui n'est pas encore tracée", () => {
    // Le graphe se dessine au fil du projecteur : survoler la droite du cadre
    // ne doit pas donner un score qui n'a pas encore été annoncé.
    assert.equal(questionSurvolee(0.95, 10, 4), 4);
    assert.equal(questionSurvolee(-0.4, 10, 4), 1, "ni à gauche de la première");
  });
});
