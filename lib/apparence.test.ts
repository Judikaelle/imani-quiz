import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import {
  ATTRIBUTS,
  CHRONO_SUR_FOND_CLAIR,
  CLES_D_APPARENCE,
  couleursDeTouche,
  DECORS,
  enTexte,
  estDecor,
  estFond,
  estTouche,
  feuilleDApparence,
  FONDS,
  POLICE_LISIBLE,
  POLICE_LUCIOLE,
  scriptDApparence,
  TAILLES_DE_TEXTE,
  finDuChrono,
  teinteDuChrono,
  TOUCHES,
  TEXTE_SUR_FOND_CLAIR,
  type ToucheId,
} from "./apparence";
import { dictionnaire } from "@/lib/i18n/dictionnaire";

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
    it(`${f.id} : texte et consignes à 4,5:1, sur le fond comme sur une carte`, () => {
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
      it(`${t.id} sur ${f.id}`, () => {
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

/**
 * Les touches aux couleurs des drapeaux, et le décor Fierté (27 novembre
 * 2026). Elles passent par les mêmes contrôles de contraste que les autres,
 * plus haut : c'est pourquoi leurs couleurs sont celles du drapeau, éclaircies
 * ou soutenues à la marge — un bleu roi pur disparaîtrait sur un fond sombre.
 */
describe("les fiertés", () => {
  it("ont leurs touches, à côté des autres", () => {
    const attendues: Record<string, string> = {
      trans: "Fierté trans",
      bi: "Fierté bi",
      nonbinaire: "Fierté non-binaire",
      lesbienne: "Fierté lesbienne",
      pan: "Fierté pan",
      ace: "Fierté ace",
    };
    for (const [id, nom] of Object.entries(attendues)) {
      assert.ok(estTouche(id), id);
      assert.ok(TOUCHES.some((t) => t.id === id), id);
      assert.equal(dictionnaire("fr").options.touches[id as ToucheId], nom);
    }
  });

  it("ont leur décor, sous l'arc-en-ciel — le seul de leurs emblèmes que la police sait dessiner", () => {
    assert.ok(estDecor("fierte"));
    const fierte = DECORS.find((d) => d.id === "fierte");
    assert.equal(dictionnaire("fr").options.decors.fierte, "Fierté");
    assert.equal(fierte?.embleme, "🌈");
    assert.equal(fierte?.semis.length, 8);
    // « Aucun » reste le dernier choix.
    assert.equal(DECORS[DECORS.length - 1].id, "aucun");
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

/**
 * La taille du texte et la réduction des animations, réglables dans le jeu.
 *
 * Il n'y avait ni l'un ni l'autre : grossir passait par le zoom du
 * navigateur, réduire les animations par le réglage du système — deux
 * endroits que tout le monde ne connaît pas, et que l'application de Steam
 * ne montre pas (audit d'accessibilité du 20 novembre 2026). Les deux se
 * posent sur <html> avant la première image, comme le fond.
 */
describe("la taille du texte et le mouvement réduit", () => {
  it("chaque taille proposée a son échelle", () => {
    const feuille = feuilleDApparence();
    assert.equal(TAILLES_DE_TEXTE[0], 100, "la première taille est la taille d'origine");
    for (const t of TAILLES_DE_TEXTE.slice(1)) {
      assert.ok(feuille.includes(`html[${ATTRIBUTS.texte}="${t}"]{--echelle-texte:${t / 100}}`), `${t} % sans règle`);
    }
  });

  /*
   * LE TEXTE GRANDIT, PAS LA MISE EN PAGE. La première version agrandissait la
   * racine : tout ce qui est mesuré en rem grandissait avec — marges, figures,
   * colonnes —, mais pas les points de rupture, que le navigateur compte dans
   * sa taille à lui. À 150 %, la royale à vingt-cinq gardait ses trois colonnes
   * de figures, devenues énormes, et les propositions s'écrivaient lettre par
   * lettre dans ce qui restait au milieu. Seules les tailles de texte suivent
   * l'échelle.
   */
  it("ne touche pas à la taille de la racine", () => {
    assert.doesNotMatch(feuilleDApparence(), /html\[data-taille-texte="\d+"\]\{font-size/);
  });

  it("fait suivre l'échelle aux tailles de texte de Tailwind", () => {
    const feuille = feuilleDApparence();
    for (const [nom, rem] of [["xs", 0.75], ["sm", 0.875], ["base", 1], ["2xl", 1.5], ["3xl", 1.875]] as const) {
      assert.ok(feuille.includes(`--text-${nom}:calc(${rem}rem * var(--echelle-texte, 1))`), `--text-${nom}`);
    }
  });

  /*
   * SAUF LES GRANDS TITRES. À 200 %, « Accessibilité » en text-5xl mesurait
   * 635 px sur un écran de 390, « Entraînement » passait sous la carte de
   * départ, et chaque page d'un téléphone défilait de côté. Un titre de 36 px
   * et plus est déjà du grand texte : il garde sa taille.
   */
  /*
   * Un mot plus large que l'écran. À 200 % sur un téléphone, « Multijoueur »
   * dans le menu Jouer ou un titre du journal élargissaient la page, qui
   * défilait de côté. Agrandi, le texte peut couper un mot ; à 100 %, rien ne
   * change.
   */
  it("laisse couper un mot trop long, dès que le texte grandit", () => {
    assert.ok(feuilleDApparence().includes(`html[${ATTRIBUTS.texte}]{overflow-wrap:anywhere;hyphens:auto}`));
  });

  it("laisse les grands titres à leur taille", () => {
    const feuille = feuilleDApparence();
    for (const nom of ["4xl", "5xl", "6xl", "7xl", "8xl", "9xl"]) {
      assert.doesNotMatch(feuille, new RegExp(`--text-${nom}:`), `--text-${nom} suit l'échelle`);
    }
  });

  it("et aux petites tailles écrites en dur dans les écrans", () => {
    // Les étiquettes à 0,6 – 0,7 rem sont celles qui ont le plus besoin de grandir.
    const racine = join(import.meta.dirname, "..");
    const fichiers = (d: string): string[] =>
      readdirSync(d).flatMap((n) => {
        const c = join(d, n);
        if (statSync(c).isDirectory()) return fichiers(c);
        return /\.tsx?$/.test(n) && !n.includes(".test.") ? [c] : [];
      });
    const fautifs = ["components", "app", "lib"]
      .flatMap((d) => fichiers(join(racine, d)))
      .filter((f) => /text-\[0\.\d+rem\]/.test(readFileSync(f, "utf8")))
      .map((f) => f.replace(racine, ""));
    assert.deepEqual(fautifs, []);
  });

  it("le script d'avant hydratation les pose", () => {
    const attributs = jouer({ [CLES_D_APPARENCE.texte]: "130", [CLES_D_APPARENCE.mouvement]: "reduit" });
    assert.equal(attributs[ATTRIBUTS.texte], "130");
    assert.equal(attributs[ATTRIBUTS.mouvement], "reduit");
  });

  it("et ignore une valeur qu'aucune règle ne lit", () => {
    const attributs = jouer({ [CLES_D_APPARENCE.texte]: "400", [CLES_D_APPARENCE.mouvement]: "tourbillon" });
    assert.equal(attributs[ATTRIBUTS.texte], undefined);
    assert.equal(attributs[ATTRIBUTS.mouvement], undefined);
  });
});

/**
 * La police très lisible : Atkinson Hyperlegible à la place de Geist pour le
 * texte courant, posée sur <html> avant la première image comme la taille du
 * texte. La feuille redéfinit `--font-sans`, que lisent le corps de page et
 * les quelques règles qui la nomment — pas `--font-display` : les titres
 * gardent leur police (voir POLICE_LISIBLE).
 */
describe("la police très lisible", () => {
  it("le script d'avant hydratation la pose", () => {
    assert.equal(jouer({ [CLES_D_APPARENCE.police]: "lisible" })[ATTRIBUTS.police], "lisible");
    assert.equal(jouer({ [CLES_D_APPARENCE.police]: "luciole" })[ATTRIBUTS.police], "luciole");
  });

  it("et ignore une valeur qu'aucune règle ne lit", () => {
    assert.equal(jouer({ [CLES_D_APPARENCE.police]: "comic" })[ATTRIBUTS.police], undefined);
    assert.equal(jouer({})[ATTRIBUTS.police], undefined);
  });

  it("la feuille remplace la police du texte courant, en gardant Geist en repli", () => {
    assert.ok(
      feuilleDApparence().includes(`html[${ATTRIBUTS.police}="lisible"]{--font-sans:var(${POLICE_LISIBLE.variable}), var(--font-geist-sans)}`),
    );
    assert.ok(
      feuilleDApparence().includes(`html[${ATTRIBUTS.police}="luciole"]{--font-sans:var(${POLICE_LUCIOLE.variable}), var(--font-geist-sans)}`),
    );
  });

  it("la mise en page charge la police sous cette variable, sans la précharger", () => {
    const layout = readFileSync(join(import.meta.dirname, "..", "app", "layout.tsx"), "utf8");
    const appel = layout.match(/Atkinson_Hyperlegible\(\{([^}]*)\}\)/)?.[1] ?? "";
    assert.match(appel, new RegExp(`variable: "${POLICE_LISIBLE.variable}"`));
    assert.match(appel, /preload: false/, "préchargée, elle partirait avec chaque page");
    assert.match(layout, /\$\{atkinson\.variable\}/, "la variable doit être posée sur <html>");
    const luciole = layout.match(/localFont\(\{([\s\S]*?)\}\);/)?.[1] ?? "";
    assert.match(luciole, new RegExp(`variable: "${POLICE_LUCIOLE.variable}"`));
    assert.match(luciole, /preload: false/, "Luciole non plus ne part pas avec chaque page");
    assert.match(layout, /\$\{luciole\.variable\}/);
  });

  it("ne touche pas aux titres", () => {
    assert.doesNotMatch(feuilleDApparence(), /data-police[^{]*\{[^}]*--font-display/);
  });
});

describe("le rouge et le vert d'un petit texte", () => {
  // Une erreur de code, « prochain : −3 », « 2 sorties » : en douze pixels, le
  // rouge et le vert vifs tombaient à 2,7:1 et 1,9:1 sur Papier.
  for (const f of FONDS.filter((fond) => fond.clair)) {
    it(`tiennent 4,5:1 sur ${f.id}, sur le fond comme sur une carte`, () => {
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

/** Une couleur à `part` posée sur `dessous`, comme `color-mix(in srgb, couleur part, transparent)` sur ce fond. */
function melange(couleur: string, dessous: string, part: number): string {
  return `#${[1, 3, 5]
    .map((i) => Math.round(parseInt(couleur.slice(i, i + 2), 16) * part + parseInt(dessous.slice(i, i + 2), 16) * (1 - part)))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

/**
 * Ce que vaut une couleur de :root dans app/globals.css — celle d'un fond
 * sombre, que feuilleDApparence ne retouche pas —, en suivant un `var()`.
 */
const FEUILLE = readFileSync(join(import.meta.dirname, "..", "app", "globals.css"), "utf8");
function fixe(nom: string): string {
  const m = FEUILLE.match(new RegExp(`${nom}:\\s*(#[0-9a-f]{6}|var\\((--[\\w-]+)\\));`, "i"));
  assert.ok(m, `${nom} n'a plus de valeur dans app/globals.css`);
  return m[2] ? fixe(m[2]) : m[1].toLowerCase();
}

describe("le rouge et le vert écrits en texte, sur un fond sombre", () => {
  // Rien ne mesurait les variantes -texte hors des fonds clairs, où elles
  // valent ce que :root leur donne — l'audit du 20 novembre 2026 le relevait :
  // seules les palettes de fond étaient gardées. Le rouge vif y tombait à
  // 4,27:1 sur une carte Ardoise.
  for (const f of FONDS.filter((fond) => !fond.clair)) {
    it(`tiennent 4,5:1 sur ${f.id}, sur le fond, une carte et l'accent`, () => {
      for (const nom of ["--candy-win-texte", "--candy-lose-texte"]) {
        for (const [sur, dessous] of [
          ["le fond", f.fond],
          ["une carte", f.carte],
          ["l'accent", f.accent],
        ]) {
          const c = contraste(fixe(nom), dessous);
          assert.ok(c >= 4.5, `${nom} sur ${sur} : ${c.toFixed(2)}:1`);
        }
      }
    });
  }
});

describe("la barre de temps", () => {
  // La piste est le texte à 8 % ; le remplissage doit s'en détacher à 3:1, le
  // seuil d'un élément graphique — c'est le seul repère visuel du temps.
  const remplissages = (f: (typeof FONDS)[number]) =>
    f.clair
      ? { court: CHRONO_SUR_FOND_CLAIR.court, fin: CHRONO_SUR_FOND_CLAIR.fin }
      : { court: fixe("--candy-p1"), fin: fixe("--candy-lose") };

  for (const f of FONDS) {
    it(`se détache de sa piste à 3:1 sur ${f.id}, sur le fond comme sur une carte`, () => {
      for (const [quand, teinte] of Object.entries(remplissages(f))) {
        for (const [sur, dessous] of [
          ["le fond", f.fond],
          ["une carte", f.carte],
        ]) {
          const c = contraste(teinte, melange(f.texte, dessous, 0.08));
          assert.ok(c >= 3, `${quand}, sur ${sur} : ${c.toFixed(2)}:1`);
        }
      }
    });
  }

  it("prend ses couleurs foncées sur un fond clair, dans la feuille", () => {
    assert.ok(
      feuilleDApparence().includes(`html[data-ton="clair"]{--chrono:${CHRONO_SUR_FOND_CLAIR.court};--chrono-fin:${CHRONO_SUR_FOND_CLAIR.fin}}`),
    );
    assert.match(FEUILLE, /--chrono:\s*var\(--candy-p1\);/);
    assert.match(FEUILLE, /--chrono-fin:\s*var\(--candy-lose\);/);
  });

  it("passe au rouge au dernier quart", () => {
    assert.equal(teinteDuChrono(1), "var(--chrono)");
    assert.equal(teinteDuChrono(0.25), "var(--chrono)");
    assert.equal(teinteDuChrono(0.24), "var(--chrono-fin)");
  });

  it("est peinte par teinteDuChrono dans chacune des trois barres", () => {
    // Une barre qui écrirait encore le bleu ou le rouge en dur les garderait
    // vifs sur Papier, et le calcul du dessus ne dirait plus rien d'elle.
    for (const fichier of ["components/quiz/tour-de-question.tsx", "components/solo/solo-play.tsx", "components/royale/trappe-de-royale.tsx"]) {
      const source = readFileSync(join(import.meta.dirname, "..", fichier), "utf8");
      assert.match(source, /teinteDuChrono\(/, fichier);
      assert.doesNotMatch(source, /0\.25\s*\?\s*"var\(--candy-lose\)"/, fichier);
    }
  });
});

/**
 * La fin du temps ne se dit pas qu'en couleur.
 *
 * Au dernier quart, la barre passait du bleu au rouge, et clignotait — mais
 * le clignotement s'arrête sous `prefers-reduced-motion`, et le rouge ne se
 * distingue pas du bleu pour tout le monde. Restait la longueur de la barre,
 * qu'on ne regarde pas en lisant les propositions (audit d'accessibilité du
 * 20 novembre 2026). Elle se hachure maintenant : un motif fixe, qui se voit
 * en niveaux de gris et sans mouvement.
 */
describe("la fin du temps", () => {
  const racine = join(import.meta.dirname, "..");
  const BARRES = ["components/quiz/tour-de-question.tsx", "components/solo/solo-play.tsx", "components/royale/trappe-de-royale.tsx"];

  it("commence au même instant que le rouge", () => {
    assert.equal(finDuChrono(0.25), false);
    assert.equal(finDuChrono(0.24), true);
    for (const reste of [1, 0.5, 0.25, 0.24, 0.1, 0]) {
      assert.equal(teinteDuChrono(reste) === "var(--chrono-fin)", finDuChrono(reste), `à ${reste}`);
    }
  });

  it("se hachure dans chacune des trois barres", () => {
    for (const fichier of BARRES) {
      const source = readFileSync(join(racine, fichier), "utf8");
      assert.match(source, /data-chrono-fin/, `${fichier} ne pose pas le repère`);
      // Le raccourci `background` en ligne effacerait le motif de la feuille.
      assert.doesNotMatch(source, /background:\s*(?:[^,;]*\?\s*)?(?:"var\(--candy-win\)"\s*:\s*)?teinteDuChrono/, `${fichier} peint la teinte par le raccourci`);
      assert.doesNotMatch(source, /style\.background\s*[!=]==?\s*teinte|style\.background\s*=\s*teinte/, fichier);
    }
  });

  it("par un motif fixe, que le mouvement réduit ne retire pas", () => {
    const css = readFileSync(join(racine, "app", "globals.css"), "utf8");
    const i = css.indexOf("[data-chrono-fin] {");
    assert.notEqual(i, -1, "la règle du repère est introuvable");
    const regle = css.slice(i, css.indexOf("}", i));
    assert.match(regle, /background-image:\s*repeating-linear-gradient/);
    assert.doesNotMatch(regle, /animation/);
  });
});

describe("enTexte", () => {
  it("passe le vert et le rouge à leur variante -texte, et laisse le reste", () => {
    assert.equal(enTexte("var(--candy-win)"), "var(--candy-win-texte)");
    assert.equal(enTexte("var(--candy-lose)"), "var(--candy-lose-texte)");
    assert.equal(enTexte("var(--candy-gold)"), "var(--candy-gold)");
    assert.equal(enTexte("var(--candy-win-texte)"), "var(--candy-win-texte)");
    assert.equal(enTexte(undefined), undefined);
  });
});
