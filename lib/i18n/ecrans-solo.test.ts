import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type ComponentProps, createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import { ExplicationSourcee } from "@/components/quiz/explication-sourcee";
import { BoutonSignaler } from "@/components/signalement/bouton-signaler";
import { CeQueTuRetiens } from "@/components/solo/ce-que-tu-retiens";
import type { Langue } from "./langues";

/**
 * Les pièces de l'Entraînement se lisent dans la langue choisie.
 *
 * Elles montent sous un fournisseur de langue, comme dans l'application ; le
 * français reste la référence, l'anglais ne laisse rien de français.
 */
const rendre = (langue: Langue, element: ReactElement) =>
  renderToStaticMarkup(createElement(FournisseurDeLangue, { langue } as ComponentProps<typeof FournisseurDeLangue>, element));

describe("les pièces de l'Entraînement", () => {
  it("le drapeau d'une question se lit en anglais, et en français par défaut", () => {
    const signaler = createElement(BoutonSignaler, { questionId: "q1", mode: "solo", partieId: "p1" });
    const en = rendre("en", signaler);
    assert.match(en, />Report</);
    assert.match(en, /aria-label="Report this question"/);
    assert.doesNotMatch(en, /Signaler/);
    assert.match(rendre("fr", signaler), />Signaler</);
  });

  it("la source d'une explication se nomme dans la langue, l'explication restant celle du corpus", () => {
    const explication = createElement(ExplicationSourcee, { texte: "Le fait.\n\nSource : https://exemple.org/a" });
    assert.match(rendre("en", explication), /Source:/);
    assert.match(rendre("fr", explication), /Source&nbsp;:|Source :/);
    assert.match(rendre("en", explication), /Le fait\./);
  });

  it("la porte de jeu dit « on prépare » dans la langue", () => {
    const porte = createElement(PorteDeJeu, {
      titre: "T",
      note: "n",
      resume: "r",
      teinte: "red",
      bordure: "red",
      encre: "black",
      enCours: true,
      onClick: () => {},
    });
    assert.match(rendre("en", porte), /Getting ready…/);
    assert.match(rendre("fr", porte), /On prépare…/);
  });

  it("« Ce que tu retiens » se lit en anglais, singulier et pluriel compris", () => {
    const retenues = { vues: 4, revues: 1, acquises: 1, resistent: 2, sues: 1 };
    const en = rendre("en", createElement(CeQueTuRetiens, { retenues, lienVersLesErreurs: true }));
    assert.match(en, /What you retain/);
    assert.match(en, /Out of 4 questions met/);
    assert.match(en, /1 question has come back at least twice/);
    assert.match(en, /Retry the 2 that resist/);
    assert.doesNotMatch(en, /Ce que tu retiens|retombée|Reprendre/);
    const un = rendre("en", createElement(CeQueTuRetiens, { retenues: { ...retenues, vues: 1 }, lienVersLesErreurs: true }));
    assert.match(un, /Out of 1 question met/);
    assert.match(rendre("fr", createElement(CeQueTuRetiens, { retenues, lienVersLesErreurs: true })), /Sur 4 questions rencontrées/);
  });

  it("« Ce que tu retiens » ne mène pas un invité vers l'Historique, qui lui est masqué", () => {
    const retenues = { vues: 4, revues: 1, acquises: 1, resistent: 2, sues: 1 };
    const invite = rendre("en", createElement(CeQueTuRetiens, { retenues, lienVersLesErreurs: false }));
    assert.match(invite, /What you retain/);
    assert.doesNotMatch(invite, /historique|Retry the 2/);
  });
});
