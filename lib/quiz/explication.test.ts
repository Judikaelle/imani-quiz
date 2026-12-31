import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { aRetenir, detacherSource, explicationCourte, explicationEnPhrases, explicationSourcee } from "@/lib/quiz/explication";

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
 * Le « Le savais-tu ? » de la trappe de royale : deux lignes au plus, et
 * jamais de « … » (Pierre, 27 octobre 2026). On garde des phrases entières, ou
 * rien.
 */
describe("explicationEnPhrases — des phrases entières, jamais coupées", () => {
  it("garde les premières phrases qui tiennent, et s'arrête avant celle qui déborde", () => {
    const texte = "Saturne compte 274 lunes. On en découvre encore chaque année. La plus grande, Titan, a une atmosphère épaisse.";
    assert.equal(explicationEnPhrases(texte, 70), "Saturne compte 274 lunes. On en découvre encore chaque année.");
    assert.equal(explicationEnPhrases(texte, 30), "Saturne compte 274 lunes.");
  });

  it("ne coupe pas après une initiale ni après « av. J.-C. »", () => {
    assert.equal(explicationEnPhrases("J. R. R. Tolkien enseignait à Oxford. Il écrivait la nuit.", 40), "J. R. R. Tolkien enseignait à Oxford.");
    assert.equal(explicationEnPhrases("Jouée en 431 av. J.-C. Elle fit scandale à Athènes. Euripide perdit le concours.", 55), "Jouée en 431 av. J.-C. Elle fit scandale à Athènes.");
  });

  it("prend ce que dit la première phrase avant son point-virgule quand elle est trop longue", () => {
    const texte = "Son fond descend à environ 1 470 mètres ; il s'étire sur 675 km, ce qui en fait le plus long lac d'eau douce du monde.";
    assert.equal(explicationEnPhrases(texte, 60), "Son fond descend à environ 1 470 mètres.");
  });

  it("rend rien plutôt qu'une phrase coupée", () => {
    const texte = "Le cloisonnisme, mis au point par Anquetin et Bernard à Paris en 1887, cerne de traits sombres de larges aplats de couleur.";
    assert.equal(explicationEnPhrases(texte, 60), "");
    assert.ok(!explicationEnPhrases(`${"mot ".repeat(80)}fin.`, 40).endsWith("…"));
  });

  it("sans sa source, comme partout", () => {
    assert.equal(explicationEnPhrases("Saturne compte 274 lunes.\n\nSource : https://fr.wikipedia.org/wiki/Saturne", 100), "Saturne compte 274 lunes.");
    assert.equal(explicationEnPhrases(null, 100), "");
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

  it("détache aussi la source d'une explication en espagnol", () => {
    const { texte, source } = detacherSource("Saturno tiene 274 lunas.\n\nFuente: https://es.wikipedia.org/wiki/Saturno");
    assert.equal(texte, "Saturno tiene 274 lunas.");
    assert.equal(source?.url, "https://es.wikipedia.org/wiki/Saturno");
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

describe("de quoi retenir la bonne réponse, au reveal", () => {
  const q = (explanation: string | null, mnemonic: string | null, factCheck: string | null = "verified") => ({ explanation, mnemonic, factCheck });

  it("l'explication sans sa source, et l'astuce", () => {
    assert.deepEqual(aRetenir(q("Saturne compte 274 lunes.\n\nSource : https://fr.wikipedia.org/wiki/Saturne", " SATURne est SATURée. ")), {
      explication: "Saturne compte 274 lunes.",
      astuce: "SATURne est SATURée.",
    });
  });

  it("des phrases entières quand elles tiennent, coupée au mot sinon", () => {
    const phrases = `${"Un fait établi, puis un autre fait. ".repeat(12)}`;
    const { explication } = aRetenir(q(phrases, null))!;
    assert.ok(explication.length <= 240 && explication.endsWith("."), explication);
    // Une seule phrase, trop longue : raccourcie, et non tue.
    assert.match(aRetenir(q("mot ".repeat(120), null))!.explication, /…$/);
  });

  it("garde l'explication d'une question signalée, et n'a rien à dire sans rien", () => {
    assert.deepEqual(aRetenir(q("Un fait douteux.", "Une astuce.", "flagged")), { explication: "", astuce: "Une astuce." });
    assert.equal(aRetenir(q(null, " ")), null);
  });
});
