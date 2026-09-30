import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DUEL_LECTURE_MS } from "@/lib/duel/lecture";
import { saigneePour } from "@/lib/duel/scoring";
import { etatDuTour } from "./tour";

const tour = (
  elapsedMs: number,
  extra: { premiere?: boolean; engage?: boolean; timerSeconds?: number; margeDeFermetureMs?: number; horsJeu?: boolean } = {},
) =>
  etatDuTour({
    elapsedMs,
    timerSeconds: extra.timerSeconds ?? 15,
    lectureMs: DUEL_LECTURE_MS,
    premiere: extra.premiere ?? false,
    engage: extra.engage ?? false,
    margeDeFermetureMs: extra.margeDeFermetureMs,
    horsJeu: extra.horsJeu,
  });

describe("l'état d'un tour", () => {
  it("garde les propositions fermées tant que l'énoncé se lit", () => {
    // Les voir pendant la lecture, c'est déjà commencer à choisir.
    const pendant = tour(-DUEL_LECTURE_MS + 500);
    assert.equal(pendant.phase, "lecture");
    assert.equal(pendant.verrouille, true);
    assert.equal(tour(0).verrouille, false, "à zéro, le chrono part et les propositions s'ouvrent");
  });

  it("réserve le décompte à la première question", () => {
    const avant = -DUEL_LECTURE_MS - 2_500;
    assert.equal(tour(avant, { premiere: true }).decompte, 3);
    assert.equal(tour(avant, { premiere: false }).decompte, 0, "les suivantes n'ont que la lecture");
  });

  it("vide la barre au rythme du chrono, sans jamais sortir de ses bornes", () => {
    assert.equal(tour(0).reste, 1);
    assert.equal(tour(7_500).reste, 0.5);
    assert.equal(tour(15_000).reste, 0);
    assert.equal(tour(40_000).reste, 0, "au-delà du chrono, la barre reste vide");
    assert.equal(tour(-3_000).reste, 1, "avant le départ, elle reste pleine");
  });

  it("annonce les secondes qui restent, arrondies vers le haut", () => {
    assert.equal(tour(0).secondesRestantes, 15);
    assert.equal(tour(1).secondesRestantes, 15, "une milliseconde ne retire pas une seconde");
    assert.equal(tour(14_001).secondesRestantes, 1);
    assert.equal(tour(15_000).secondesRestantes, 0);
    assert.equal(tour(-2_000).secondesRestantes, 15, "le décompte ne mange pas le chrono");
  });

  it("chiffre le retard tant que la certitude n'est pas posée", () => {
    assert.equal(tour(14_000).saignee, 0, "dans les temps, rien à payer");
    assert.equal(tour(24_000).saignee, saigneePour(9_000));
    assert.equal(tour(24_000, { engage: true }).saignee, 0, "engagé, le chrono ne court plus pour lui");
  });

  it("ne referme le tour que sur la certitude, jamais sur le chrono", () => {
    assert.equal(tour(5_000).verrouille, false);
    assert.equal(tour(5_000, { engage: true }).verrouille, true);
    // Ce test affirmait l'inverse — « le chrono ferme aussi » — et c'est ce que
    // le jeu faisait. Or le journal de la 0.25.0 et la page « Le temps » du
    // tuto promettent aux joueurs que « la question reste jouable » passé le
    // temps imparti, et que c'est le score qui paie. Verrouiller au chrono
    // sautait la saignée entière : on passait à la question suivante à
    // l'instant où elle aurait dû commencer à courir.
    assert.equal(tour(15_000).verrouille, false, "passé le chrono, on peut encore répondre");
    assert.equal(tour(40_000).verrouille, false, "et jusqu'au bout de la grâce");
    assert.ok(tour(40_000).saignee > tour(15_500).saignee, "mais chaque seconde coûte plus cher");
  });

  it("suit le chrono allongé d'une question longue", () => {
    // `timerSeconds` porte la limite de CETTE question, pas celle de la
    // session : une question longue a plus de temps, et la barre doit le dire.
    const longue = tour(20_000, { timerSeconds: 38 });
    assert.equal(longue.timeUp, false);
    assert.equal(longue.verrouille, false);
    assert.equal(longue.saignee, 0);
  });

  it("ferme les propositions une marge avant l'échéance, si on la demande — jamais sans", () => {
    // limitMs = 15_000 ici. Sans marge (défaut d'aujourd'hui), le
    // verrouillage attend `engage` ou la fin de la phase de réponse — jamais
    // le chrono seul, comme le confirme le test précédent.
    assert.equal(tour(14_700).verrouille, false, "sans marge demandée, le chrono seul ne verrouille jamais");
    // Avec une marge de 300 ms, la fermeture arrive 300 ms avant l'échéance :
    // à 14_700 (= 15_000 − 300) elle est déjà tombée, à 14_699 pas encore.
    assert.equal(tour(14_699, { margeDeFermetureMs: 300 }).verrouille, false, "juste avant la marge, encore ouvert");
    assert.equal(tour(14_700, { margeDeFermetureMs: 300 }).verrouille, true, "pile sur la marge, déjà fermé");
    assert.equal(tour(15_000, { margeDeFermetureMs: 300 }).verrouille, true, "et bien sûr après l'échéance elle-même");
  });

  it("ferme les propositions à qui est hors jeu, du début à la fin de la question", () => {
    // En royale, une joueuse éliminée reste à table et regarde : la question
    // s'affiche, mais le serveur refuse sa réponse — en silence. Les
    // propositions restaient cliquables, et la tuile choisie se peignait
    // comme si la réponse était partie.
    for (const t of [0, 5_000, 14_000]) {
      assert.equal(tour(t, { horsJeu: true }).verrouille, true, `à ${t} ms, une joueuse hors jeu pouvait répondre`);
    }
    assert.equal(tour(5_000).verrouille, false, "sans hors-jeu, rien ne change");
  });
});
