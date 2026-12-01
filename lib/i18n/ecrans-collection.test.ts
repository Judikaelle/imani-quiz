import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type ComponentProps, createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { BulleDEmote } from "@/components/figure/bulle-d-emote";
import { BoutonEmote } from "@/components/figure/menu-emotes";
import { ListeDesParties } from "@/components/historique/liste-des-parties";
import { CATALOGUE } from "@/lib/album/catalogue";
import { ficheTraduite } from "@/lib/album/traduire";
import { ACCESSOIRES, BADGES, BOUCHES, CATEGORIES, COIFFES, COULEURS, decrireFigure, FORMES, nomDe, YEUX } from "@/lib/figure/figure";
import { EMOTES } from "@/lib/figure/emotes";
import { historiqueDe } from "@/lib/stats/historique";
import { dictionnaire } from "./dictionnaire";
import { en as traductionEn } from "./en";
import type { Langue } from "./langues";

const rendre = (langue: Langue, element: ReactElement) =>
  renderToStaticMarkup(createElement(FournisseurDeLangue, { langue } as ComponentProps<typeof FournisseurDeLangue>, element));

const en = dictionnaire("en");
const fr = dictionnaire("fr");

describe("la collection se lit en anglais", () => {
  it("chaque autocollant du catalogue a son titre, sa légende et sa case traduits", () => {
    for (const e of CATALOGUE) {
      const f = ficheTraduite(en, e.titre, e.sous, e.comment);
      assert.notEqual(f.titre, "", e.titre);
      assert.notEqual(f.sous, e.sous, `« ${e.titre} » : légende restée en français`);
      assert.notEqual(f.comment, e.comment, `« ${e.titre} » : consigne restée en français`);
      assert.equal(ficheTraduite(fr, e.titre).sous, e.sous);
    }
  });

  it("un autocollant inconnu reste en français, avec sa légende", () => {
    assert.deepEqual(ficheTraduite(en, "Inconnu", "Une légende"), { titre: "Inconnu", sous: "Une légende", comment: "" });
  });

  it("chaque réglage d'une figure est nommé, dans les deux langues", () => {
    const listes = { couleur: COULEURS, forme: FORMES, yeux: YEUX, bouche: BOUCHES, coiffe: COIFFES, accessoire: ACCESSOIRES, badge: BADGES };
    for (const c of CATEGORIES) {
      for (const o of listes[c.id]) {
        assert.equal(nomDe(c.id, o.id, fr.collection.figure), o.nom, `${c.id}/${o.id} en français`);
        // La traduction elle-même : le dictionnaire fusionné retombe sur le français.
        const traduit = (traductionEn.collection?.figure?.options?.[c.id] as Record<string, string | undefined> | undefined)?.[o.id];
        assert.ok(traduit, `${c.id}/${o.id} sans nom anglais`);
      }
    }
  });

  it("la figure se décrit dans la langue", () => {
    const f = { couleur: "ff5fa8", forme: "rond", yeux: "ronds", bouche: "sourire", coiffe: "couronne", accessoire: "aucun", badge: "bi" } as const;
    assert.equal(decrireFigure(f), "Rond rose, couronne, drapeau bisexuel");
    assert.equal(decrireFigure(f, fr.collection.figure), "Rond rose, couronne, drapeau bisexuel");
    assert.equal(decrireFigure(f, en.collection.figure), "Pink ball, crown, bisexual flag");
  });

  it("chaque emote a son nom et sa phrase", () => {
    for (const e of EMOTES) {
      const table = (e.genre === "phrase" ? en.collection.emotes.texte : en.collection.emotes.noms) as Record<string, string | undefined>;
      assert.ok(table[e.texte], `emote « ${e.texte} » sans traduction`);
    }
  });

  it("la bulle d'une emote en phrase se lit dans la langue de qui regarde", () => {
    assert.match(rendre("en", createElement(BulleDEmote, { emote: "Bien joué !" })), /Nicely played!/);
    assert.match(rendre("fr", createElement(BulleDEmote, { emote: "Bien joué !" })), /Bien joué !/);
    assert.match(rendre("en", createElement(BulleDEmote, { emote: "🎉" })), /🎉/);
  });

  it("le bouton d'une emote en phrase montre la phrase dans la langue, et garde le français à envoyer", () => {
    const emote = EMOTES.find((e) => e.texte === "Bien joué !")!;
    const html = rendre("en", createElement(BoutonEmote, { emote, onJouer: () => {} }));
    assert.match(html, /<span aria-hidden="true">Nicely played!<\/span>/);
    assert.match(html, /data-emote="Bien joué !"/);
  });

  it("la liste des parties met les lignes en phrases, dans la langue", () => {
    const lignes = historiqueDe(
      {
        resultats: [
          {
            id: "p1",
            genre: "partie",
            quand: new Date("2026-10-30T10:00:00Z"),
            theme: null,
            issue: "victoire",
            contre: { code: "multi", joueurs: 4 },
            bilan: { code: "rang", rang: 2, sur: 4 },
            lien: "/multi/p1",
          },
        ],
        matchs: [],
        seances: [],
      },
      "pierre",
      () => "All subjects",
    );
    const html = rendre("en", createElement(ListeDesParties, { lignes }));
    assert.match(html, /Multiplayer, 4 players/);
    assert.match(html, /2nd of 4/);
    assert.match(html, /Filter games/);
    assert.doesNotMatch(html, /sur 4|Multijoueur/);
    const fran = rendre("fr", createElement(ListeDesParties, { lignes }));
    assert.match(fran, /Multijoueur à 4/);
    assert.match(fran, /2e sur 4/);
  });
});
