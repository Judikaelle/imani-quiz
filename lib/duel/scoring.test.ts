import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Confidence } from "@/lib/quiz/confidence";
import { CHRONO_ACTUEL, DUEL_STAKE_GRACE_SECONDS } from "./chrono";
import {
  comboBonus,
  DUEL_COMBO_MAX_BONUS,
  questionPoints,
  questionTimerSeconds,
  saigneePour,
  tempsDeReponse,
  scoreDuel,
} from "./scoring";

const q = (o: Partial<Parameters<typeof questionPoints>[0]> = {}) =>
  questionPoints({
    correct: true,
    confidence: "medium",
    combo: 1,
    speedBonus: false,
    answeredAtMs: 3_000,
    limitMs: 15_000,
    ...o,
  });

describe("le barème d'une question", () => {
  it("une bonne réponse vaut la base plus cinq, ajustée par l'annonce", () => {
    const attendu: [Confidence, number][] = [
      ["low", 8],
      ["unsure", 9],
      ["medium", 10],
      ["high", 11],
      ["certain", 12],
    ];
    for (const [confidence, points] of attendu) {
      assert.equal(q({ confidence }).points, points, `juste + ${confidence}`);
    }
  });

  it("une mauvaise réponse garde la base, que l'annonce entame ou non", () => {
    // La punition croît plus vite que la récompense : c'est ce qui donne à
    // chaque cran une plage où il est le meilleur choix.
    const attendu: [Confidence, number][] = [
      ["low", 7],
      ["unsure", 6],
      ["medium", 5],
      ["high", 3],
      ["certain", 0],
    ];
    for (const [confidence, points] of attendu) {
      assert.equal(q({ correct: false, confidence }).points, points, `faux + ${confidence}`);
    }
  });

  it("se tromper les yeux fermés efface la base, et rien de plus", () => {
    // Le pire choix du jeu. Il ne descend pas sous zéro : un score négatif
    // découragerait durablement de miser, ce qui viderait le jeu de son sel.
    assert.equal(q({ correct: false, confidence: "certain" }).points, 0);
  });

  it("une question sans annonce vaut sa base et son résultat", () => {
    assert.equal(q({ confidence: null }).points, 10);
    assert.equal(q({ correct: false, confidence: null }).points, 5);
  });

  it("la série s'applique à la réponse qui la complète, et plafonne", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 9].map(comboBonus), [0, 1, 2, 3, 4, 4, 4]);
    assert.equal(comboBonus(99), DUEL_COMBO_MAX_BONUS);
    assert.equal(q({ combo: 3 }).points, 12, "10 + 2 de série");
  });

  it("la vitesse ajoute un point, et un seul", () => {
    assert.equal(q({ speedBonus: true }).points, 11);
  });
});

describe("le temps d'un tour", () => {
  it("est celui de l'engagement, pas du premier clic", () => {
    // Cliquer une proposition ne termine rien : on peut encore en changer, et
    // le chrono court jusqu'à ce qu'on annonce sa certitude. Départager sur
    // le premier clic revenait à chronométrer une hésitation.
    assert.equal(tempsDeReponse({ answeredAtMs: 3_100, stakedAtMs: 5_170 }), 5_170);
  });

  it("retombe sur le premier clic quand rien n'a été engagé", () => {
    assert.equal(tempsDeReponse({ answeredAtMs: 3_100, stakedAtMs: null }), 3_100);
    assert.equal(tempsDeReponse({ answeredAtMs: 3_100 }), 3_100);
  });

  it("départage la vitesse sur l'engagement", () => {
    // Le cas de la capture : l'hôte clique une proposition plus tôt, mais
    // s'engage plus tard. C'est l'engagement qui compte.
    const rep = (username: string, answeredAtMs: number, stakedAtMs: number) => ({
      username,
      questionId: "q1",
      correct: true,
      answeredAtMs,
      stakedAtMs,
      confidence: "medium" as Confidence,
    });
    const { host, guest } = scoreDuel(
      ["q1"],
      "pierre",
      "tony",
      [rep("pierre", 3_100, 8_000), rep("tony", 5_600, 6_000)],
      () => 15_000,
    );
    assert.equal(guest.perQuestion.get("q1")?.speedBonus, 1, "tony s'est engagé le premier");
    assert.equal(host.perQuestion.get("q1")?.speedBonus, 0);
  });
});

describe("la saignée du temps", () => {
  it("ne coûte rien tant que le chrono tient", () => {
    assert.equal(saigneePour(0), 0);
    assert.equal(saigneePour(2_999), 0);
    assert.equal(q({ answeredAtMs: 15_000 }).saignee, 0);
  });

  it("coûte un point toutes les trois secondes, puis davantage", () => {
    // Trois paliers de trois tics : −1, puis −2, puis −3.
    const cumuls: [number, number][] = [
      [3, 1],
      [6, 2],
      [9, 3],
      [12, 5],
      [15, 7],
      [18, 9],
      [21, 12],
      [24, 15],
      [27, 18],
      [36, 30],
      [45, 45],
    ];
    for (const [secondes, cumul] of cumuls) {
      assert.equal(saigneePour(secondes * 1000), cumul, `${secondes} s de retard`);
    }
  });

  it("compte depuis l'engagement, pas depuis la réponse", () => {
    // Le chrono court jusqu'à la certitude : répondre vite puis hésiter
    // quinze secondes sur son annonce se paie, sans quoi ne rien engager
    // serait le moyen le plus sûr de ne rien perdre.
    const tardif = q({ answeredAtMs: 2_000, stakedAtMs: 24_000, limitMs: 15_000 });
    assert.equal(tardif.retardMs, 9_000);
    assert.equal(tardif.saignee, 3);

    // Et l'engagement dans les temps ne coûte rien, si tardive que soit la
    // réponse elle-même.
    assert.equal(q({ answeredAtMs: 14_000, stakedAtMs: 14_500, limitMs: 15_000 }).saignee, 0);
  });

  it("retombe sur le temps de réponse quand rien n'a été engagé", () => {
    // Les réponses d'avant la colonne stakedAtMs : la saignée valait zéro
    // pour elles, elle doit continuer de valoir zéro.
    assert.equal(q({ answeredAtMs: 24_000, stakedAtMs: null, limitMs: 15_000 }).saignee, 3);
  });

  it("se mesure au retard sur le chrono, pas au temps total", () => {
    assert.equal(q({ answeredAtMs: 24_000, limitMs: 15_000 }).saignee, 3, "neuf secondes de retard");
    assert.equal(q({ answeredAtMs: 24_000, limitMs: 15_000 }).retardMs, 9_000);
  });
});

describe("le duel entier", () => {
  const LIMITE = () => 15_000;
  const reponse = (username: string, questionId: string, correct: boolean, answeredAtMs: number, confidence: Confidence | null = "medium") => ({
    username,
    questionId,
    correct,
    answeredAtMs,
    confidence,
  });

  it("n'accorde la vitesse que si les deux ont juste", () => {
    const { host, guest } = scoreDuel(
      ["q1", "q2"],
      "pierre",
      "tony",
      [
        // q1 : les deux justes, pierre le premier → il prend le point.
        reponse("pierre", "q1", true, 2_000),
        reponse("tony", "q1", true, 5_000),
        // q2 : pierre plus rapide mais tony se trompe → personne.
        reponse("pierre", "q2", true, 1_000),
        reponse("tony", "q2", false, 9_000),
      ],
      LIMITE,
    );
    assert.equal(host.perQuestion.get("q1")?.speedBonus, 1);
    assert.equal(guest.perQuestion.get("q1")?.speedBonus, 0);
    assert.equal(host.perQuestion.get("q2")?.speedBonus, 0, "se précipiter contre une erreur ne rapporte rien");
  });

  it("ne donne la vitesse à personne à égalité de temps", () => {
    const { host, guest } = scoreDuel(
      ["q1"],
      "pierre",
      "tony",
      [reponse("pierre", "q1", true, 4_000), reponse("tony", "q1", true, 4_000)],
      LIMITE,
    );
    assert.equal(host.perQuestion.get("q1")?.speedBonus, 0);
    assert.equal(guest.perQuestion.get("q1")?.speedBonus, 0);
  });

  it("brise la série à la première erreur", () => {
    const { host } = scoreDuel(
      ["q1", "q2", "q3", "q4"],
      "pierre",
      null,
      [
        reponse("pierre", "q1", true, 1_000),
        reponse("pierre", "q2", true, 1_000),
        reponse("pierre", "q3", false, 1_000),
        reponse("pierre", "q4", true, 1_000),
      ],
      LIMITE,
    );
    assert.equal(host.perQuestion.get("q2")?.comboBonus, 1, "deuxième d'affilée");
    assert.equal(host.perQuestion.get("q4")?.comboBonus, 0, "la série repart de zéro");
    assert.equal(host.bestCombo, 2);
  });

  it("une question laissée sans réponse ne rapporte rien, et brise la série", () => {
    // La base récompense d'avoir joué la question : se taire ne la mérite pas.
    // Elle était due quand même, et c'est ce qui posait un plancher à 5 — une
    // fois dessus, les silences suivants ne coûtaient plus rien du tout.
    const { host } = scoreDuel(
      ["q1", "q2", "q3"],
      "pierre",
      null,
      [reponse("pierre", "q1", true, 1_000), reponse("pierre", "q3", true, 1_000)],
      LIMITE,
    );
    assert.equal(host.perQuestion.get("q2")?.points, 0, "une question muette ne rapporte rien");
    assert.equal(host.perQuestion.get("q2")?.base, 0, "pas même sa base");
    assert.equal(host.perQuestion.get("q2")?.saignee, 10, "dix points, c'est tout ce qu'il avait");
    assert.equal(host.perQuestion.get("q2")?.cumul, 0, "le silence descend jusqu'à zéro");
    assert.equal(host.perQuestion.get("q3")?.comboBonus, 0, "la série est brisée");
    assert.equal(host.points, 10, "tout repris, puis la dernière question");
  });

  it("une question sans réponse ne prend que ce que le temps a mangé", () => {
    // C'est le cas qui distinguait les deux règles. Avec un score de cent
    // points, ne pas répondre coûtait tout ; il coûte maintenant ce que la
    // saignée a eu le temps de prendre, soit la grâce entière.
    const grosScore = ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "muette"];
    const { host } = scoreDuel(
      grosScore,
      "pierre",
      null,
      grosScore.slice(0, 8).map((qid) => reponse("pierre", qid, true, 1_000)),
      LIMITE,
    );
    const avant = 8 * 5 + 8 * 5 + (0 + 1 + 2 + 3 + 4 + 4 + 4 + 4); // base, juste, série plafonnée
    assert.equal(host.perQuestion.get("muette")?.saignee, saigneePour(DUEL_STAKE_GRACE_SECONDS * 1000));
    assert.equal(host.points, avant - saigneePour(DUEL_STAKE_GRACE_SECONDS * 1000));
  });

  it("chaque question porte le score qu'on a à cet instant, saignée comprise", () => {
    // Le projecteur, la courbe et le récapitulatif refaisaient chacun leur
    // cumul à partir des points de la question — sans la saignée, qui n'y est
    // pas. Trois écrans annonçaient donc un total que la partie ne comptait
    // pas, et le dernier sticker pouvait couronner qui avait perdu.
    //
    // Le cumul est posé ici, par le seul qui le tienne vraiment.
    const qids = ["q1", "q2", "q3"];
    const { host } = scoreDuel(
      qids,
      "pierre",
      null,
      [
        reponse("pierre", "q1", true, 1_000),
        // Engagée bien après le chrono : la saignée mord.
        { ...reponse("pierre", "q2", true, 2_000), stakedAtMs: 45_000 },
        reponse("pierre", "q3", true, 1_000),
      ],
      LIMITE,
    );
    const detail = qids.map((q) => host.perQuestion.get(q)!);
    assert.ok(detail[1].saignee > 0, "la question du milieu devait saigner");

    assert.equal(detail.at(-1)!.cumul, host.points, "le dernier cumul est le score final");
    let attendu = 0;
    for (const d of detail) {
      attendu += d.points - d.saignee;
      assert.equal(d.cumul, attendu, "un cumul avance du net de sa question, jamais de son brut");
    }
  });

  it("la saignée ne fait jamais descendre sous zéro", () => {
    const { host } = scoreDuel(
      ["q1"],
      "pierre",
      null,
      // Première question, aucun score derrière : rien à prélever.
      [reponse("pierre", "q1", true, 60_000)],
      LIMITE,
    );
    assert.equal(host.perQuestion.get("q1")?.saignee, 0, "on ne prend pas ce qui n'existe pas");
    assert.ok(host.points >= 0);
  });

  it("la saignée mord sur le score courant, pas sur la question", () => {
    const { host } = scoreDuel(
      ["q1", "q2"],
      "pierre",
      null,
      [reponse("pierre", "q1", true, 1_000), reponse("pierre", "q2", true, 27_000)],
      LIMITE,
    );
    // q1 : 10. q2 : 12 s de retard → 5 points mangés, puis 11 marqués
    // (10 + 1 de série).
    assert.equal(host.perQuestion.get("q2")?.saignee, 5);
    assert.equal(host.points, 10 - 5 + 11);
  });
});

describe("questionTimerSeconds", () => {
  const question = (texte: string, choix: string[] = [], image: string | null = null) =>
    ({ question: texte, choices: choix, image }) as never;
  const propositions = ["Une proposition qui prend son temps", "Une autre, tout aussi bavarde", "Une troisième", "La dernière"];
  const aujourdhui = (timerSeconds: number) => ({ timerSeconds, chronoVersion: CHRONO_ACTUEL });
  const davant = (timerSeconds: number) => ({ timerSeconds, chronoVersion: null });

  it("laisse le chrono réglé à une question courte", () => {
    assert.equal(questionTimerSeconds(question("Capitale ?"), aujourdhui(15)), 15);
    assert.equal(questionTimerSeconds(question("Capitale ?"), davant(15)), 15);
  });

  it("garde le chrono réglé sur une question longue ou illustrée — c'est celui qu'on a choisi", () => {
    // Le chrono s'étirait d'une seconde par quinze caractères au-delà de
    // quatre-vingt-dix, et de trois secondes pour une image, jusqu'à deux fois
    // et demie la base : réglé à 10 s, il en durait 15 ou 25 sans que rien ne
    // le dise. La lecture a sa propre phase, avant le chrono.
    assert.equal(questionTimerSeconds(question("x".repeat(2_000), propositions), aujourdhui(10)), 10);
    assert.equal(questionTimerSeconds(question("Que voit-on ?", [], "https://exemple.org/image.png"), aujourdhui(10)), 10);
  });

  it("rend le chrono réglé sans question en main", () => {
    assert.equal(questionTimerSeconds(null, aujourdhui(20)), 20);
    assert.equal(questionTimerSeconds(null, davant(20)), 20);
  });

  it("relit une partie d'avant avec le chrono étiré qu'elle a eu", () => {
    // AUCUN SCORE N'EST ENREGISTRÉ : l'historique, le bilan et les Playoffs
    // rejouent le barème à la lecture, et la saignée dépend de ce chrono.
    // Relue au chrono réglé, une partie d'avant aurait changé de score — et
    // une manche de Playoffs, de vainqueur.
    const texte = "x".repeat(200);
    assert.equal(questionTimerSeconds(question(texte), davant(15)), 15 + Math.ceil((200 - 90) / 15));
    assert.equal(questionTimerSeconds(question("Que voit-on ?", [], "https://exemple.org/image.png"), davant(10)), 13);
    // Plafonné à deux fois et demie la base.
    assert.equal(questionTimerSeconds(question("x".repeat(2_000), propositions), davant(10)), 25);
  });

  it("n'étire que les parties sans version, et plus aucune depuis", () => {
    assert.equal(questionTimerSeconds(question("x".repeat(200)), { timerSeconds: 15, chronoVersion: 1 }), 23);
    assert.equal(questionTimerSeconds(question("x".repeat(200)), { timerSeconds: 15, chronoVersion: 2 }), 15);
  });
});
