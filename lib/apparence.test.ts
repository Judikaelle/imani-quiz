import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import {
  ATTRIBUTS,
  CLES_D_APPARENCE,
  couleursDeTouche,
  DECORS,
  estDecor,
  estFond,
  estTouche,
  feuilleDApparence,
  FONDS,
  scriptDApparence,
  TOUCHES,
  TEXTE_SUR_FOND_CLAIR,
} from "./apparence";

/** Luminance relative et contraste, tels que les WCAG les définissent. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function contraste(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** L'encre des contours et des boutons allumés — `.dark` dans app/globals.css. */
const ENCRE = "#0d0418";

describe("les fonds restent lisibles", () => {
  for (const f of FONDS) {
    it(`${f.nom} : texte et consignes à 4,5:1, sur le fond comme sur une carte`, () => {
      for (const [quoi, couleur] of [
        ["texte", f.texte],
        ["texte discret", f.discret],
      ] as const) {
        for (const [sur, dessous] of [
          ["fond", f.fond],
          ["carte", f.carte],
        ] as const) {
          const c = contraste(couleur, dessous);
          assert.ok(c >= 4.5, `${quoi} sur ${sur} : ${c.toFixed(2)}:1`);
        }
      }
    });
  }
});

describe("les touches restent visibles sur chaque fond", () => {
  for (const f of FONDS) {
    for (const t of TOUCHES) {
      it(`${t.nom} sur ${f.nom}`, () => {
        const [principale, seconde] = couleursDeTouche(t.id, f.id);
        // La principale dessine l'anneau de focus : 3:1, le seuil d'un élément
        // d'interface. La seconde colore des titres.
        assert.ok(contraste(principale, f.fond) >= 3, `principale : ${contraste(principale, f.fond).toFixed(2)}:1`);
        assert.ok(contraste(seconde, f.fond) >= 3, `seconde : ${contraste(seconde, f.fond).toFixed(2)}:1`);
        // Un choix allumé s'écrit en encre sur la principale.
        assert.ok(contraste(principale, ENCRE) >= 4.5, `encre sur principale : ${contraste(principale, ENCRE).toFixed(2)}:1`);
      });
    }
  }
});

describe("les listes", () => {
  it("n'ont pas deux fois le même identifiant", () => {
    for (const liste of [FONDS, TOUCHES, DECORS]) {
      const ids = liste.map((x) => x.id);
      assert.equal(new Set(ids).size, ids.length, ids.join(", "));
    }
  });

  it("reconnaissent leurs valeurs, et rien d'autre", () => {
    assert.ok(estFond("papier") && estTouche("agrume") && estDecor("espace"));
    for (const faux of [null, "", "rouge", 3, "__proto__"]) {
      assert.equal(estFond(faux) || estTouche(faux) || estDecor(faux), false, String(faux));
    }
  });
});

describe("la feuille de style", () => {
  const css = feuilleDApparence();

  it("porte chaque fond hors défaut, et chaque touche dans ses deux variantes", () => {
    for (const f of FONDS.slice(1)) assert.match(css, new RegExp(`html\\[data-fond="${f.id}"\\]\\{--background:${f.fond};`));
    for (const t of TOUCHES.slice(1)) {
      assert.ok(css.includes(`html[data-touche="${t.id}"]{--candy-gold:${t.sombre[0]};--candy-magic:${t.sombre[1]}}`), t.id);
      assert.ok(css.includes(`html[data-ton="clair"][data-touche="${t.id}"]{--candy-gold:${t.clair[0]};`), t.id);
    }
  });

  it("n'affiche qu'un décor à la fois, le défaut quand rien n'est choisi", () => {
    assert.ok(css.includes(`[data-decor-jeu]{display:none}`));
    assert.ok(css.includes(`html:not([data-decor]) [data-decor-jeu="friandises"]{display:contents}`));
  });
});

/** Joue le script d'avant hydratation contre un stockage et un <html> de papier. */
function jouer(stockage: Record<string, string>) {
  const attributs: Record<string, string> = {};
  runInNewContext(scriptDApparence(), {
    localStorage: { getItem: (k: string) => stockage[k] ?? null },
    document: { documentElement: { setAttribute: (n: string, v: string) => (attributs[n] = v) } },
  });
  return attributs;
}

describe("le script d'avant hydratation", () => {
  it("pose le fond, son ton, la touche et le décor enregistrés", () => {
    const attributs = jouer({
      [CLES_D_APPARENCE.fond]: "papier",
      [CLES_D_APPARENCE.touche]: "lagon",
      [CLES_D_APPARENCE.decor]: "espace",
    });
    assert.deepEqual(attributs, {
      [ATTRIBUTS.fond]: "papier",
      [ATTRIBUTS.ton]: "clair",
      [ATTRIBUTS.touche]: "lagon",
      [ATTRIBUTS.decor]: "espace",
    });
  });

  it("ignore une valeur inconnue plutôt que de poser un attribut qu'aucune règle ne lit", () => {
    assert.deepEqual(jouer({ [CLES_D_APPARENCE.fond]: "hasOwnProperty", [CLES_D_APPARENCE.touche]: "rouge" }), {});
  });

  it("ne casse rien quand le stockage est refusé", () => {
    assert.doesNotThrow(() =>
      runInNewContext(scriptDApparence(), {
        localStorage: {
          getItem: () => {
            throw new Error("refusé");
          },
        },
        document: { documentElement: { setAttribute: () => {} } },
      }),
    );
  });
});

describe("le rouge et le vert d'un petit texte", () => {
  // Une erreur de code, « prochain : −3 », « 2 sorties » : en douze pixels, le
  // rouge et le vert vifs tombaient à 2,7:1 et 1,9:1 sur Papier.
  for (const f of FONDS.filter((fond) => fond.clair)) {
    it(`tiennent 4,5:1 sur ${f.nom}, sur le fond comme sur une carte`, () => {
      for (const [quoi, couleur] of Object.entries(TEXTE_SUR_FOND_CLAIR)) {
        for (const [sur, fond] of [
          ["le fond", f.fond],
          ["une carte", f.carte],
          ["l'accent", f.accent],
        ]) {
          const c = contraste(couleur, fond);
          assert.ok(c >= 4.5, `${quoi} sur ${sur} : ${c.toFixed(2)}:1`);
        }
      }
    });
  }

  it("prennent le relais sur un fond clair, dans la feuille", () => {
    const feuille = feuilleDApparence();
    assert.match(feuille, new RegExp(`html\\[data-ton="clair"\\]\\{--candy-lose-texte:${TEXTE_SUR_FOND_CLAIR.perdu};--candy-win-texte:${TEXTE_SUR_FOND_CLAIR.gagne}\\}`));
  });
});
