import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ECART_D_ANNONCE_MAX_MS, tempsRetenu } from "./chrono";

/**
 * Le temps que le navigateur annonce, et ce que le serveur en retient.
 *
 * Le navigateur date le clic à l'instant du clic : c'est ce qui épargne à
 * chacun sa latence réseau. Mais une annonce à zéro, forgée à la main, était
 * retenue telle quelle : point de vitesse à chaque question, saignée effacée,
 * départage au classement (audit du 1er décembre 2026). L'annonce reste crue,
 * dans la limite de ce qu'une connexion peut expliquer.
 */
describe("tempsRetenu", () => {
  it("croit le navigateur à quelques centaines de millisecondes près", () => {
    assert.equal(tempsRetenu(4_200, 4_700), 4_200);
  });

  it("ne retient pas une annonce plus lente que ce que le serveur a vu", () => {
    assert.equal(tempsRetenu(9_000, 4_700), 4_700);
  });

  it("ne retient pas une annonce à zéro sur une réponse arrivée dix secondes après le départ", () => {
    assert.equal(tempsRetenu(0, 10_000), 10_000 - ECART_D_ANNONCE_MAX_MS);
  });

  it("laisse une marge qu'une connexion lente explique", () => {
    assert.ok(ECART_D_ANNONCE_MAX_MS >= 1_500 && ECART_D_ANNONCE_MAX_MS <= 3_000, `${ECART_D_ANNONCE_MAX_MS} ms`);
  });

  it("reste à zéro au plus bas, et sans annonce prend le temps du serveur", () => {
    assert.equal(tempsRetenu(0, 800), 0);
    assert.equal(tempsRetenu(undefined, 3_000), 3_000);
    assert.equal(tempsRetenu(Number.NaN, 3_000), 3_000);
  });
});
