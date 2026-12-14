import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type ComponentProps, createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { NouveautesDesJoueurs } from "@/components/menu/nouveautes-des-joueurs";
import { ChoixDeLArrivee } from "@/components/quiz/choix-de-l-arrivee";
import { SectionAnimations } from "@/components/quiz/options/animations";
import { SectionApparence } from "@/components/quiz/options/apparence";
import { OptionsPanel } from "@/components/quiz/options/panneau";
import { SectionClavier, SectionManette } from "@/components/quiz/options/sections";
import { DECORS, FONDS, TOUCHES } from "@/lib/apparence";
import { SAIGNEES } from "@/lib/animations";
import { ARRIVEES } from "@/lib/arrivee";
import { NOUVEAUTES } from "@/lib/nouveautes";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { en as traductionEn } from "@/lib/i18n/en";
import type { Langue } from "@/lib/i18n/langues";

/**
 * Les Options et le cadre du journal se lisent dans la langue choisie.
 *
 * Chaque nom de fond, de touche, de décor, d'arrivée et de saignée vit dans
 * le dictionnaire, rangé par identifiant : un identifiant sans nom afficherait
 * « undefined » en pleine partie.
 */
const rendre = (langue: Langue, element: ReactElement) =>
  renderToStaticMarkup(createElement(FournisseurDeLangue, { langue } as ComponentProps<typeof FournisseurDeLangue>, element));

describe("les noms des réglages d'apparence", () => {
  it("chaque identifiant a un nom dans chaque langue, et l'anglais ne reprend pas le français", () => {
    const listes = [
      ["fonds", FONDS.map((f) => f.id)],
      ["touches", TOUCHES.map((t) => t.id)],
      ["decors", DECORS.map((d) => d.id)],
    ] as const;
    for (const [branche, ids] of listes) {
      const fr = dictionnaire("fr").options[branche] as Record<string, string>;
      // La traduction elle-même, pas le dictionnaire fusionné : celui-ci
      // retombe sur le français, et un nom manquant y passait inaperçu.
      const en = (traductionEn.options?.[branche] ?? {}) as Record<string, string | undefined>;
      for (const id of ids) {
        assert.ok(fr[id]?.length > 0, `fr : ${branche}.${id}`);
        assert.ok((en[id]?.length ?? 0) > 0, `en : ${branche}.${id}`);
      }
      assert.deepEqual(Object.keys(fr).sort(), [...ids].sort(), `fr : ${branche} n'a que des identifiants du catalogue`);
    }
    for (const [branche, ids] of [
      ["arrivees", ARRIVEES.map((a) => a.id)],
      ["saignees", SAIGNEES.map((s) => s.id)],
    ] as const) {
      for (const langue of ["fr", "en"] as const) {
        const d = dictionnaire(langue).options[branche] as Record<string, { nom: string; quoi: string }>;
        for (const id of ids) {
          assert.ok(d[id]?.nom.length > 0 && d[id]?.quoi.length > 0, `${langue} : ${branche}.${id}`);
        }
        assert.deepEqual(Object.keys(d).sort(), [...ids].sort(), `${langue} : ${branche}`);
      }
    }
  });
});

describe("l'écran Options", () => {
  it("se lit en anglais, sans reste de français", () => {
    const pieces = [
      createElement(OptionsPanel, {}),
      createElement(SectionApparence),
      createElement(SectionAnimations),
      createElement(SectionManette),
      createElement(SectionClavier),
      createElement(ChoixDeLArrivee),
    ];
    for (const p of pieces) {
      const html = rendre("en", p);
      assert.doesNotMatch(html, /Apparence|Manette|Clavier|Aperçu|Rejouer|Saignée|Fond</, html.slice(0, 200));
    }
    assert.match(rendre("en", createElement(SectionClavier)), /Pause menu, or close a window/);
    assert.match(rendre("en", createElement(SectionApparence)), /Candy night/);
    assert.match(rendre("fr", createElement(SectionApparence)), /Bonbon nuit/);
  });

  it("le bandeau de la manette se lit dans chaque langue", () => {
    assert.match(rendre("fr", createElement(SectionManette)), /Croix directionnelle/);
    assert.match(rendre("en", createElement(SectionManette)), /D-pad/);
  });
});

describe("les Nouveautés des joueurs", () => {
  it("parlent la langue de la page, sans version ni chantier", () => {
    const en = rendre("en", createElement(NouveautesDesJoueurs));
    const fr = rendre("fr", createElement(NouveautesDesJoueurs));
    assert.ok(en.includes(NOUVEAUTES[0].nouveautes[0].en.split("**")[2].replaceAll("'", "&#x27;")), "la ligne anglaise est rendue");
    assert.ok(fr.includes(NOUVEAUTES[0].nouveautes[0].fr.split("**")[2].replaceAll("'", "&#x27;")), "la ligne française est rendue");
    assert.doesNotMatch(en, /lang="fr"/);
    // Le gras se rend en gras, pas en astérisques.
    for (const page of [fr, en]) assert.ok(page.includes("<strong") && !page.includes("**"), "le gras est rendu");
    // Ni version, ni qui a livré, ni l'heure : ça ne regarde que le chantier (Pierre, 10 et 14 décembre 2026).
    for (const page of [fr, en]) assert.doesNotMatch(page, /Tony|Pierre| h \d\d|v?\d+\.\d+\.\d+/);
  });
});
