import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { DateLocale } from "@/components/ui/date-locale";
import { dateLisible, FUSEAU_DU_SERVEUR } from "@/lib/heure-locale";

/**
 * Une date d'historique, dans le fuseau de qui la lit.
 *
 * Les écrans serveur formataient dans le fuseau de la machine qui les rend :
 * UTC chez Vercel. Une séance lancée le 1er octobre à 0 h 30, heure de Paris,
 * s'affichait « 30/09 ». Le test se place en UTC, comme les fonctions de
 * Vercel : sur une machine réglée à l'heure d'Europe, il ne verrait rien.
 */
process.env.TZ = "UTC";

// Le 1er octobre 2026 à 0 h 30 à Paris — encore le 30 septembre en UTC.
const MINUIT_ET_DEMIE = Date.UTC(2026, 8, 30, 22, 30);
const JOUR_MOIS = { day: "2-digit", month: "2-digit" } as const;

describe("une date d'historique", () => {
  it("se lit à l'heure de Paris quand le serveur la rend", () => {
    assert.equal(
      dateLisible(MINUIT_ET_DEMIE, JOUR_MOIS, FUSEAU_DU_SERVEUR),
      "01/10",
    );
  });

  it("le composant rend l'heure de Paris côté serveur, et garde l'instant exact", () => {
    // Le navigateur la réécrit ensuite dans son propre fuseau ; le rendu
    // serveur et l'hydratation, eux, doivent tomber d'accord — sur Paris.
    const html = renderToStaticMarkup(
      // eslint-disable-next-line react/no-children-prop -- createElement typé exige `children` dans les props
      createElement(FournisseurDeLangue, {
        langue: "fr",
        children: createElement(DateLocale, {
          ms: MINUIT_ET_DEMIE,
          options: JOUR_MOIS,
        }),
      }),
    );
    assert.match(html, />01\/10</);
    assert.match(html, /datetime="2026-09-30T22:30:00\.000Z"/i);
  });

  it("dateLisible suit la langue demandée", () => {
    const options: Intl.DateTimeFormatOptions = { month: "long" };
    assert.equal(
      dateLisible(MINUIT_ET_DEMIE, options, FUSEAU_DU_SERVEUR),
      "octobre",
    );
    assert.equal(
      dateLisible(MINUIT_ET_DEMIE, options, FUSEAU_DU_SERVEUR, "en"),
      "October",
    );
  });

  it("le composant rend la date dans la langue du fournisseur", () => {
    const html = renderToStaticMarkup(
      // eslint-disable-next-line react/no-children-prop -- createElement typé exige `children` dans les props
      createElement(FournisseurDeLangue, {
        langue: "en",
        children: createElement(DateLocale, {
          ms: MINUIT_ET_DEMIE,
          options: { month: "long" },
        }),
      }),
    );
    assert.match(html, />October</);
  });
});
