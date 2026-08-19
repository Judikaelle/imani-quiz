import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isCloseEnough, levenshtein, normalizeForComparison } from "./similarity";

describe("normalizeForComparison", () => {
  it("met en minuscule et retire les espaces superflus", () => {
    assert.equal(normalizeForComparison("  Paris  "), "paris");
  });

  it("retire les accents", () => {
    assert.equal(normalizeForComparison("élève"), "eleve");
  });

  it("retire l'article initial (le/la/les/l'), apostrophe droite ou typographique", () => {
    assert.equal(normalizeForComparison("Le Bangladesh"), "bangladesh");
    assert.equal(normalizeForComparison("la Seine"), "seine");
    assert.equal(normalizeForComparison("les Alpes"), "alpes");
    assert.equal(normalizeForComparison("l'Italie"), "italie");
    assert.equal(normalizeForComparison("l’Italie"), "italie");
  });

  it("ne retire pas un article qui n'est pas en tête de chaîne", () => {
    assert.equal(normalizeForComparison("Rio de la Plata"), "rio de la plata");
  });
});

describe("levenshtein", () => {
  it("distance nulle pour deux chaînes identiques", () => {
    assert.equal(levenshtein("chat", "chat"), 0);
  });

  it("compte une substitution comme 1", () => {
    assert.equal(levenshtein("chat", "chit"), 1);
  });

  it("compte une insertion ou une suppression comme 1", () => {
    assert.equal(levenshtein("chat", "chats"), 1);
    assert.equal(levenshtein("chats", "chat"), 1);
  });
});

// Le seuil de isCloseEnough grandit avec la longueur du mot attendu — voir
// lib/text/similarity.ts. Chaque cas ci-dessous compare deux chaînes de
// même longueur (des substitutions pures, faciles à recompter à la main)
// pile à la frontière du seuil, dans un sens puis dans l'autre.
describe("isCloseEnough", () => {
  it("accepte une réponse exacte", () => {
    assert.ok(isCloseEnough("Paris", "Paris"));
  });

  it("refuse une chaîne vide", () => {
    assert.ok(!isCloseEnough("", "Paris"));
  });

  it("ignore l'article et les accents avant de comparer", () => {
    assert.ok(isCloseEnough("Bangladesh", "Le Bangladesh"));
    assert.ok(isCloseEnough("eleve", "élève"));
  });

  it("mot court (4 lettres ou moins) : 1 faute tolérée, 2 refusées", () => {
    assert.ok(isCloseEnough("lior", "lion")); // 1 substitution (n -> r)
    assert.ok(!isCloseEnough("liar", "lion")); // 2 substitutions (o -> a, n -> r)
  });

  it("mot moyen (5 à 9 lettres) : 2 fautes tolérées, 3 refusées", () => {
    assert.ok(isCloseEnough("Arjentime", "Argentine")); // 2 substitutions
    assert.ok(!isCloseEnough("Arjentimo", "Argentine")); // 3 substitutions
  });

  it("mot long (plus de 9 lettres) : 3 fautes tolérées, 4 refusées", () => {
    assert.ok(isCloseEnough("kasablenco", "casablanca")); // 3 substitutions
    assert.ok(!isCloseEnough("kasablenxo", "casablanca")); // 4 substitutions
  });
});
