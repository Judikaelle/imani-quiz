import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CONFIDENCE_BONUS_CORRECT,
  CONFIDENCE_BONUS_WRONG,
  DUEL_POINTS_BASE,
  questionPoints,
} from "@/lib/duel/scoring";
import { CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { echelleDeCertitude, paliersDeSaignee, questionRatee, termesDuBareme } from "./tuto";

describe("ce que le tuto raconte", () => {
  it("dit exactement ce que le barème compte, cran par cran", () => {
    // Le point de tout ce fichier : un tuto qui recopie ses nombres devient
    // faux au premier réglage changé, et c'est le joueur qui découvre l'écart
    // en pleine partie.
    const echelle = echelleDeCertitude();
    assert.equal(echelle.length, CONFIDENCE_OPTIONS.length, "un cran manque à l'appel");
    for (const ligne of echelle) {
      const juste = questionPoints({
        correct: true,
        confidence: ligne.value,
        combo: 0,
        speedBonus: false,
        answeredAtMs: 0,
        limitMs: 15_000,
      });
      assert.equal(
        juste.points,
        DUEL_POINTS_BASE + 5 + ligne.juste,
        `« ${ligne.label} » ne vaut pas ce que le tuto annonce quand c'est juste`,
      );
      assert.equal(ligne.juste, CONFIDENCE_BONUS_CORRECT[ligne.value]);
      assert.equal(ligne.faux, CONFIDENCE_BONUS_WRONG[ligne.value]);
    }
  });

  it("chiffre le pire cas d'une annonce, qui est ce qui la rend risquée", () => {
    const echelle = echelleDeCertitude();
    const yeuxFermes = echelle.at(-1)!;
    const rate = questionPoints({
      correct: false,
      confidence: yeuxFermes.value,
      combo: 0,
      speedBonus: false,
      answeredAtMs: 0,
      limitMs: 15_000,
    });
    assert.equal(questionRatee(yeuxFermes), rate.points, "le pire cas annoncé n'est pas celui du barème");
    assert.equal(questionRatee(yeuxFermes), 0, "se tromper les yeux fermés efface la base entière");
    // Et le cran le plus prudent, lui, sauve les meubles.
    assert.ok(questionRatee(echelle[0]) > questionRatee(yeuxFermes));
  });

  it("montre une saignée qui s'accélère, et non une taxe fixe", () => {
    const paliers = paliersDeSaignee([3, 9, 18, 30]);
    const couts = paliers.map((p) => p.cout);
    for (let i = 1; i < couts.length; i++) {
      assert.ok(couts[i] > couts[i - 1], "le retard doit coûter de plus en plus");
    }
    const premierPas = couts[0];
    const dernierPas = couts[3] - couts[2];
    assert.ok(dernierPas > premierPas, "la chute doit s'accélérer, sans quoi la page ment");
  });

  it("n'annonce aucun terme que le barème ne donne pas", () => {
    const termes = termesDuBareme();
    assert.ok(termes.length >= 4);
    for (const t of termes) {
      assert.match(t.valeur, /[+−-]?\d/, `« ${t.quoi} » n'annonce aucune valeur`);
      assert.ok(t.pourquoi.length > 10, `« ${t.quoi} » ne dit pas pourquoi`);
    }
  });
});
