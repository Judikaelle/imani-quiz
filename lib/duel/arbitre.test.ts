import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DUEL_STAKE_GRACE_SECONDS, doitArbitrer } from "@/lib/duel/queries";
import { questionComplete } from "@/lib/duel/arbitre";

const partie = (depuisMs: number | null, timerSeconds = 15) => ({
  hostUsername: "pierre",
  guestUsername: "tony",
  questionStartedAt: depuisMs === null ? null : new Date(1_000_000 - depuisMs),
  timerSeconds,
});

describe("qui arbitre", () => {
  it("l'hôte, toujours", () => {
    assert.equal(doitArbitrer(partie(2_000), "pierre", 1_000_000), true);
    assert.equal(doitArbitrer(partie(null), "pierre", 1_000_000), true);
  });

  it("pas l'invité, tant que la question est dans les temps", () => {
    // C'est tout le gain : deux joueurs qui sondent, un seul qui écrit.
    assert.equal(doitArbitrer(partie(2_000), "tony", 1_000_000), false);
    assert.equal(doitArbitrer(partie(15_000), "tony", 1_000_000), false);
  });

  it("l'invité reprend la main quand la question est restée ouverte trop longtemps", () => {
    // Le filet : si l'hôte ferme son onglet au milieu d'une question, personne
    // ne la fermerait, et le duel resterait ouvert indéfiniment.
    const bienApres = (15 + DUEL_STAKE_GRACE_SECONDS) * 1000 + 1;
    assert.equal(doitArbitrer(partie(bienApres), "tony", 1_000_000), true);
  });

  it("n'arbitre pas pour un invité sur une partie qui n'a pas commencé", () => {
    assert.equal(doitArbitrer(partie(null), "tony", 1_000_000), false);
  });

  it("personne d'autre, jamais", () => {
    // La route vérifie bien qu'on est du duel — mais après avoir arbitré.
    // Un connecté étranger à la partie faisait donc tourner celle des autres
    // avant de recevoir son 403, et pour un match il créait même la manche
    // suivante. La garde a sa place ici : c'est la fonction qui dit qui
    // arbitre.
    const bienApres = (15 + DUEL_STAKE_GRACE_SECONDS) * 1000 + 1;
    assert.equal(doitArbitrer(partie(2_000), "mallory", 1_000_000), false);
    assert.equal(doitArbitrer(partie(bienApres), "mallory", 1_000_000), false);
  });

  it("suit le chrono de la partie, pas une durée fixe", () => {
    const long = (30 + DUEL_STAKE_GRACE_SECONDS) * 1000 - 1;
    assert.equal(doitArbitrer(partie(long, 30), "tony", 1_000_000), false);
    assert.equal(doitArbitrer(partie(long + 2, 30), "tony", 1_000_000), true);
  });
});

describe("quand une question se referme", () => {
  const limitMs = 15_000;
  const grace = DUEL_STAKE_GRACE_SECONDS * 1000;
  const duel = { hostUsername: "pierre", guestUsername: "tony" };
  const mise = { username: "tony", confidence: "high" };
  const sansMise = { username: "tony", confidence: null };

  it("laisse la question ouverte pendant la saignée, pour qui n'a rien répondu", () => {
    // C'EST LA RÈGLE ANNONCÉE AUX JOUEURS. Le journal de la 0.25.0 : « Le
    // chrono ne ferme plus la question : il commence à manger le score […] la
    // question reste jouable ». La page « Le temps » du tuto le répète.
    //
    // L'arbitre fermait pourtant le tour d'un joueur muet dès `timeUp`. Résultat :
    // la question suivante arrivait à la seconde où la saignée aurait dû
    // commencer à courir — et le barème, lui, facturait la grâce entière.
    assert.equal(questionComplete(duel, [mise], limitMs + 200, limitMs), false);
    assert.equal(questionComplete(duel, [], limitMs + 200, limitMs), false, "deux joueurs muets attendent aussi");
    assert.equal(questionComplete(duel, [mise], limitMs + grace - 1, limitMs), false, "jusqu'au bout de la grâce");
  });

  it("la referme au bout de la grâce, quand il n'y a plus rien à perdre", () => {
    assert.equal(questionComplete(duel, [mise], limitMs + grace, limitMs), true);
    assert.equal(questionComplete(duel, [], limitMs + grace, limitMs), true);
  });

  it("la referme tout de suite quand les deux ont posé leur certitude", () => {
    const deux = [{ username: "pierre", confidence: "low" }, mise];
    assert.equal(questionComplete(duel, deux, 3_000, limitMs), true);
  });

  it("attend la certitude de qui a répondu sans la poser", () => {
    // Noter sa certitude se fait hors du chrono : le point de l'annonce est de
    // s'engager avant de savoir, pas de cliquer vite.
    assert.equal(questionComplete(duel, [{ username: "pierre", confidence: "low" }, sansMise], 3_000, limitMs), false);
  });
});
