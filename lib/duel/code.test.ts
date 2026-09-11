import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { codeAleatoire, codeUnique } from "@/lib/duel/code";

describe("le code d'un salon", () => {
  it("ne contient aucun caractère qui s'entende de deux façons", () => {
    // Un code se dicte à voix haute : « zéro » et « O », « un » et « I »
    // s'échangent, et celui qui rejoint se voit répondre « salon introuvable ».
    //
    // Le L n'est pas de la liste, alors que les deux commentaires d'origine
    // l'y mettaient. Ce test dit ce que le code fait, pas ce qu'ils
    // annonçaient : le jour où l'on tranche pour l'exclure, c'est ici qu'on
    // l'ajoute.
    for (let i = 0; i < 200; i++) {
      assert.doesNotMatch(codeAleatoire(), /[0O1I]/, "caractère ambigu dans le code");
    }
  });

  it("fait la longueur demandée, cinq par défaut", () => {
    assert.equal(codeAleatoire().length, 5);
    assert.equal(codeAleatoire(8).length, 8);
  });
});

describe("un code que personne n'a déjà", () => {
  it("retente tant que le tirage tombe sur un code pris", async () => {
    let demandes = 0;
    const code = await codeUnique(async () => ++demandes < 3, "duel");
    assert.equal(demandes, 3, "il aurait dû retenter");
    assert.equal(code.length, 5);
  });

  it("renonce plutôt que de boucler, et dit de quel salon il s'agit", async () => {
    await assert.rejects(
      () => codeUnique(async () => true, "match"),
      /code de match unique/,
      "le message doit nommer le salon : les deux ne s'enquêtent pas au même endroit",
    );
  });
});
