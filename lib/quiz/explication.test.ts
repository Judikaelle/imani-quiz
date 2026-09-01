import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { explicationCourte } from "@/lib/quiz/explication";

describe("l'explication ramenée au projecteur", () => {
  it("coupe à la source", () => {
    assert.equal(
      explicationCourte("Ces Jeux ont réuni 240 athlètes. Source : https://fr.wikipedia.org/wiki/Jeux_olympiques"),
      "Ces Jeux ont réuni 240 athlètes.",
    );
  });

  it("accepte les variantes de marqueur", () => {
    const attendu = "Paris est la capitale.";
    for (const suite of [
      " — Source : Wikipédia FR",
      " (Source : Larousse)",
      " Sources : Wikipédia, Larousse",
      " D'après Wikipédia FR.",
    ]) {
      assert.equal(explicationCourte(`Paris est la capitale.${suite}`), attendu, suite);
    }
  });

  it("retire une adresse laissée seule, sans marqueur", () => {
    // Le cas qui débordait de la carte : une URL n'offre aucune coupure où
    // revenir à la ligne, elle sort du cadre plutôt que de s'y plier.
    assert.equal(
      explicationCourte("Les premiers Jeux modernes. https://fr.wikipedia.org/wiki/Jeux_olympiques_d%27été"),
      "Les premiers Jeux modernes.",
    );
  });

  it("ne laisse pas pendre la ponctuation de la source", () => {
    assert.equal(explicationCourte("Un fait vérifié — Source : Wikipédia"), "Un fait vérifié");
  });

  it("s'arrête à un mot entier quand c'est trop long", () => {
    const long = `${"mot ".repeat(80)}fin`;
    const court = explicationCourte(long, 40);
    assert.ok(court.length <= 41, `trop long : ${court.length}`);
    assert.ok(court.endsWith("…"));
    assert.ok(!court.includes("mo…"), "coupé au milieu d'un mot");
  });

  it("laisse tranquille une explication déjà courte et sans source", () => {
    assert.equal(explicationCourte("Deux mots suffisent."), "Deux mots suffisent.");
  });

  it("rend une chaîne vide plutôt que de planter sur rien", () => {
    assert.equal(explicationCourte(null), "");
    assert.equal(explicationCourte(undefined), "");
    assert.equal(explicationCourte("   "), "");
  });
});
