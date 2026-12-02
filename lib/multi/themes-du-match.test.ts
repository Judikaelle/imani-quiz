import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { ALL_THEMES, RANDOM_THEME } from "@/lib/duel/match-format";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { resolveThemes } from "./themes-du-match";

/**
 * Le programme des matières d'un Playoffs.
 *
 * Ces cas se vérifiaient sur des matchs de duel (lib/duel/match.test.ts),
 * retirés avec lui le 4 octobre 2026 ; le calcul, lui, sert les Playoffs du
 * Multijoueur, et se vérifie maintenant pour lui-même.
 */
let cleanup: () => void;
before(async () => {
  ({ cleanup } = await useTestDb());
  await seedThemes([
    { slug: "cg-histoire", name: "Histoire", questions: 20 },
    { slug: "cg-geographie", name: "Géographie", questions: 20 },
    { slug: "cg-sciences", name: "Sciences", questions: 20 },
  ]);
});
after(() => cleanup());

describe("le tirage des thèmes", () => {
  // Le choix par défaut depuis le 27 octobre 2026 (Pierre) : une manche
  // ouverte à tout le corpus, et non une matière tirée au hasard.
  it("« Toutes les matières » : aucune manche n'a de thème, toutes piochent partout", async () => {
    const themes = await resolveThemes(3, "all", undefined, "qcm");
    assert.deepEqual(themes, [null, null, null]);
  });

  it("tire un thème différent par manche quand on le demande", async () => {
    const themes = await resolveThemes(3, "random-per-round", undefined, "qcm");
    assert.equal(themes.length, 3);
    assert.equal(new Set(themes).size, 3, `attendu 3 thèmes distincts, obtenu ${JSON.stringify(themes)}`);
  });

  it("laisse une manche sans thème quand on la veut ouverte à tout", async () => {
    // « Toutes les matières » n'est pas un thème : c'est l'absence de filtre,
    // et la manche pioche alors dans tout le corpus.
    const themes = await resolveThemes(3, "manual", [ALL_THEMES, "cg-geographie", RANDOM_THEME], "qcm");
    assert.equal(themes[0], null);
    assert.equal(themes[1], "cg-geographie");
    assert.equal(typeof themes[2], "string", "la troisième est tirée au sort");
  });

  it("respecte les thèmes choisis et tire ceux laissés au hasard", async () => {
    const themes = await resolveThemes(3, "manual", ["cg-geographie", RANDOM_THEME, "cg-histoire"], "qcm");
    assert.equal(themes[0], "cg-geographie");
    assert.equal(themes[2], "cg-histoire");
    assert.ok(themes[1], "la manche laissée au hasard doit quand même recevoir un thème");
  });

  it("tire un thème pour toute manche laissée vide en mode manuel", async () => {
    const themes = await resolveThemes(3, "manual", ["cg-sciences"], "qcm");
    assert.equal(themes[0], "cg-sciences");
    assert.ok(themes[1] && themes[2], "les manches non renseignées sont tirées au sort");
  });
});

describe("le tirage aléatoire respecte le mode du match", () => {
  it("ne tire jamais un thème dépourvu de questions dans ce mode", async () => {
    // cg-solo-libre ne porte que du texte libre : un match en QCM ne doit
    // jamais le tirer, sans quoi la manche n'a plus rien à piocher — et pour
    // une manche créée par l'arbitre, l'exception gèlerait la salle.
    await seedThemes([{ slug: "cg-solo-libre", name: "Libre pur", questions: 12, mode: "libre" }]);
    for (let essai = 0; essai < 12; essai++) {
      const themes = await resolveThemes(5, "random-per-round", undefined, "qcm");
      assert.equal(themes.includes("cg-solo-libre"), false, `thème sans question QCM tiré : ${JSON.stringify(themes)}`);
    }
  });
});

describe("un programme écrit à la main", () => {
  // Audit du 1er décembre 2026 : chaque manche reçue s'écrivait telle quelle,
  // et seule la première était vérifiée. Une manche 2 au slug inventé faisait
  // échouer chaque lancement de la manche suivante : le match restait en
  // cours, sans suite, pour toute la table.
  it("tire au sort une manche dont la matière n'existe pas, au lieu de l'écrire", async () => {
    const themes = await resolveThemes(3, "manual", ["cg-histoire", "cg-inventee", "<b>n'importe quoi</b>"], "qcm");
    assert.equal(themes[0], "cg-histoire");
    for (const t of themes.slice(1)) {
      assert.ok(t === null || ["cg-histoire", "cg-geographie", "cg-sciences"].includes(t), `manche écrite : ${JSON.stringify(t)}`);
    }
  });
});
