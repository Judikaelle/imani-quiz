import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { detacherSource, explicationCourte, explicationSourcee } from "@/lib/quiz/explication";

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

/**
 * La source détachée du texte, pour « Mes erreurs ».
 *
 * L'écran affichait l'explication telle quelle, adresse comprise : cent vingt
 * caractères qui ne se lisent pas, ne se cliquent pas, et poussent la carte
 * hors de son cadre. On en tire un mot sur lequel appuyer.
 */
describe("detacherSource", () => {
  it("rend le nom du site plutôt que son adresse", () => {
    const { texte, source } = detacherSource(
      "Le mont Blanc culmine à 4 806 m. Source : https://fr.wikipedia.org/wiki/Mont_Blanc",
    );
    assert.equal(source?.libelle, "Wikipédia");
    assert.equal(source?.url, "https://fr.wikipedia.org/wiki/Mont_Blanc");
    assert.equal(texte, "Le mont Blanc culmine à 4 806 m.");
  });

  it("déduit le nom des autres sites du domaine", () => {
    assert.equal(detacherSource("Voir https://www.larousse.fr/x").source?.libelle, "Larousse");
    assert.equal(detacherSource("Voir https://www.britannica.com/y").source?.libelle, "Britannica");
  });

  it("laisse dehors la ponctuation qui referme la phrase", () => {
    // Un point ou une parenthèse collés au bout donnent un lien mort.
    assert.equal(
      detacherSource("Un fait établi (https://fr.wikipedia.org/wiki/Chat).").source?.url,
      "https://fr.wikipedia.org/wiki/Chat",
    );
  });

  it("ne propose rien quand le texte ne cite personne", () => {
    const { texte, source } = detacherSource("Une explication sans source.");
    assert.equal(source, null);
    assert.equal(texte, "Une explication sans source.");
  });

  it("ne propose rien pour une adresse qui n'en est pas une", () => {
    // Mieux vaut pas de lien qu'un lien qui ne mène nulle part.
    assert.equal(detacherSource("Voir https://").source, null);
  });

  it("supporte un texte absent", () => {
    assert.deepEqual(detacherSource(null), { texte: "", source: null });
  });
});

/**
 * L'Entraînement coupe l'explication à 400 caractères — et la coupe emportait
 * la source avec l'adresse : on ne pouvait pas aller vérifier ce qu'on venait
 * d'apprendre.
 */
describe("explicationSourcee", () => {
  const longue = `${"Un fait établi, puis un autre. ".repeat(20)}Source : https://fr.wikipedia.org/wiki/Chat`;

  it("garde la source d'une explication qu'elle raccourcit", () => {
    const { texte, source } = explicationSourcee(longue, 120);
    assert.ok(texte.length <= 121, "le texte n'est pas raccourci");
    assert.ok(!texte.includes("http"), "l'adresse reste dans le texte");
    assert.equal(source?.url, "https://fr.wikipedia.org/wiki/Chat");
    assert.equal(source?.libelle, "Wikipédia");
  });

  it("rend le texte entier, sans l'adresse, quand rien ne borne sa longueur", () => {
    const { texte, source } = explicationSourcee(longue);
    assert.equal(texte, detacherSource(longue).texte);
    assert.equal(source?.libelle, "Wikipédia");
  });
});
