import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { EnTeteDeLaCourse, MonAddition } from "@/components/multi/course-au-classement";
import { texteLu } from "@/lib/a11y/texte-lu";
import type { LigneDeRecap } from "@/lib/multi/etat";
import type { Confidence } from "@/lib/quiz/confidence";
import { courseDe, type DetailDesPoints, placeDansLaCourse } from "./course-au-classement";

/**
 * La course au classement, à l'oreille.
 *
 * Pendant la révélation du Multijoueur, l'en-tête de la course était une
 * région vivante : chaque vague et chaque dépassement y passaient, précédés
 * de « 👑 », « ▲ », « ▼ » ou « ◀◀ ralenti », que le lecteur d'écran prononce
 * par leur nom. Et la seule phrase qui regardait la personne — sa place,
 * sous le tableau — restait muette. Relevé par l'audit d'accessibilité du
 * 20 novembre 2026.
 */
const JOUEURS = ["toi", "bip", "pixel"];
const AVANT = { bip: 38, toi: 35, pixel: 34 };
const d = (reponse: number, mise: number): DetailDesPoints => ({ retard: 0, reponse, mise, chrono: 0, serie: 0 });
const REPONSES: Record<string, { correct: boolean; confidence: Confidence }> = {
  toi: { correct: true, confidence: "high" },
  pixel: { correct: true, confidence: "certain" },
  bip: { correct: false, confidence: "certain" },
};
const COURSE = courseDe({
  avant: AVANT,
  detail: { toi: d(10, 1), pixel: d(10, 2), bip: d(5, -5) },
  reponses: REPONSES,
  joueurs: JOUEURS,
});
const LIGNE = { reponses: { toi: { confidence: "high" } } } as unknown as LigneDeRecap;

describe("la place dans la course, dite", () => {
  it("se dit sans flèche ni exposant, et compte les places", () => {
    const p = placeDansLaCourse({ rangAvant: 3, rangApres: 2, premiere: false })!;
    assert.equal(p.affichee, "Tu passes 2ᵉ");
    assert.equal(p.fleche, "▲1");
    assert.equal(p.parlee, "Tu passes 2e, 1 place de gagnée.");
    assert.equal(placeDansLaCourse({ rangAvant: 1, rangApres: 3, premiere: false })!.parlee, "Tu recules à la 3e place, 2 places de perdues.");
    assert.equal(placeDansLaCourse({ rangAvant: 2, rangApres: 1, premiere: false })!.parlee, "Tu prends la tête !");
    assert.equal(placeDansLaCourse({ rangAvant: undefined, rangApres: 1, premiere: true })!.parlee, "Tu pars 1re.");
    assert.equal(placeDansLaCourse({ rangAvant: undefined, rangApres: 2, premiere: false }), null);
  });
});

describe("la course au classement, au lecteur d'écran", () => {
  it("ne débite pas le fil des dépassements dans une région vivante", () => {
    for (let t = 0; t <= COURSE.duree; t += 100) {
      const html = renderToStaticMarkup(createElement(FournisseurDeLangue, { langue: "fr" } as ComponentProps<typeof FournisseurDeLangue>, createElement(EnTeteDeLaCourse, { course: COURSE, t, username: "toi" })));
      assert.doesNotMatch(html, /aria-live="(polite|assertive)"/, `à ${t} ms`);
      assert.doesNotMatch(texteLu(html), /[👑▲▼◀]/u, `à ${t} ms : ${texteLu(html)}`);
    }
  });

  it("dit ma place, dans une région vivante montée dès le départ", () => {
    const props = { course: COURSE, username: "toi", ligne: LIGNE, rangAvant: 2, rangApres: 1, premiere: false };
    const auDepart = renderToStaticMarkup(createElement(FournisseurDeLangue, { langue: "fr" } as ComponentProps<typeof FournisseurDeLangue>, createElement(MonAddition, { ...props, t: 0 })));
    assert.match(auDepart, /aria-live="polite"/);
    const fin = renderToStaticMarkup(createElement(FournisseurDeLangue, { langue: "fr" } as ComponentProps<typeof FournisseurDeLangue>, createElement(MonAddition, { ...props, t: COURSE.duree })));
    const vivante = fin.match(/<div aria-live="polite"[^>]*>([^<]*)<\/div>/);
    assert.equal(vivante?.[1], "Tu prends la tête !");
    assert.doesNotMatch(texteLu(fin), /[▲▼]/u);
  });
});
