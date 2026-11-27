import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DRAPEAUX, svgDeFigure } from "./dessin";
import {
  ACCESSOIRES,
  BADGES,
  CATEGORIES,
  decalageDeVie,
  decrireFigure,
  encoderFigure,
  estFigure,
  type Figure,
  figureAuHasard,
  figureDe,
  figureDeBot,
  FORMES,
  figureTiree,
  lireFigure,
  memeFigure,
  PAIRES,
  paireDe,
  YEUX,
} from "./figure";

const ROSE: Figure = { couleur: "ff5fa8", forme: "rond", yeux: "tarte", bouche: "sourire", coiffe: "couronne", accessoire: "aucun", badge: "aucun" };

describe("une figure en texte", () => {
  it("s'écrit et se relit à l'identique", () => {
    const texte = encoderFigure(ROSE);
    assert.equal(texte, "fig:ff5fa8.rond.tarte.sourire.couronne.aucun");
    assert.deepEqual(lireFigure(texte), ROSE);
  });

  it("refuse un champ hors de la liste, un champ en trop ou en moins, et tout le reste", () => {
    for (const texte of [
      "fig:000000.rond.tarte.sourire.couronne.aucun",
      "fig:ff5fa8.carre.tarte.sourire.couronne.aucun",
      "fig:ff5fa8.rond.tarte.sourire.couronne",
      "fig:ff5fa8.rond.tarte.sourire.couronne.aucun.aucun",
      "ff5fa8.rond.tarte.sourire.couronne.aucun",
      "renard",
      "",
      null,
      7,
      { couleur: "ff5fa8" },
    ]) {
      assert.equal(estFigure(texte), false, JSON.stringify(texte));
    }
  });

  it("chaque catégorie a ses identifiants sans doublon ni point, qui casserait l'encodage", () => {
    for (const c of CATEGORIES) {
      assert.equal(new Set(c.options.map((o) => o.id)).size, c.options.length, c.id);
      for (const o of c.options) assert.match(o.id, /^[a-z0-9]+$/, `${c.id} : ${o.id}`);
    }
  });
});

describe("une figure tirée", () => {
  it("est la même pour la même graine, partout", () => {
    assert.deepEqual(figureTiree("joueur:tony"), figureTiree("joueur:tony"));
    assert.ok(estFigure(encoderFigure(figureTiree("joueur:tony"))));
  });

  it("varie d'une graine à l'autre", () => {
    const tirees = new Set(Array.from({ length: 40 }, (_, i) => encoderFigure(figureTiree(`joueur:${i}`))));
    assert.ok(tirees.size >= 38, `${tirees.size} figures différentes sur 40`);
  });

  it("au hasard, n'est jamais celle qu'on a déjà", () => {
    // Un hasard qui retire d'abord exactement la figure qu'on a — six tirages
    // à zéro —, puis autre chose.
    const actuelle = figureTiree("", () => 0);
    let k = 0;
    const hasard = () => (k++ < 6 ? 0 : 0.9);
    assert.ok(!memeFigure(figureAuHasard(actuelle, hasard), actuelle));
  });
});

describe("la figure d'un joueur", () => {
  it("se lit telle quelle quand elle est encodée", () => {
    assert.deepEqual(figureDe(encoderFigure(ROSE), "tony"), ROSE);
  });

  it("traduit un ancien emoji en une figure tirée de lui — toujours la même, quel que soit le joueur", () => {
    // Quelques identifiants de l'ancienne galerie, tels que l'historique les garde.
    for (const id of ["renard", "panda", "tigre", "baleine", "chauvesouris"]) {
      assert.deepEqual(figureDe(id, "tony"), figureDe(id, "pierre"), id);
      assert.ok(estFigure(encoderFigure(figureDe(id, "tony"))));
    }
  });

  it("sans rien, prend celle tirée de son nom", () => {
    assert.deepEqual(figureDe(null, "tony"), figureDe(undefined, "tony"));
    assert.notDeepEqual(figureDe(null, "tony"), figureDe(null, "pierre"));
  });
});

describe("la figure d'un bot", () => {
  it("ne reprend jamais la paire couleur et forme d'une personne présente", () => {
    for (let i = 0; i < 60; i++) {
      const libre = figureDeBot(`bot:bip#${i}`, new Set());
      const prise = new Set([paireDe(libre)]);
      assert.notEqual(paireDe(figureDeBot(`bot:bip#${i}`, prise)), paireDe(libre), `bot:bip#${i}`);
    }
  });

  it("garde ses yeux, sa bouche et sa coiffe quand sa paire est prise", () => {
    const libre = figureDeBot("bot:watt", new Set());
    const deplacee = figureDeBot("bot:watt", new Set([paireDe(libre)]));
    assert.equal(deplacee.yeux, libre.yeux);
    assert.equal(deplacee.bouche, libre.bouche);
    assert.equal(deplacee.coiffe, libre.coiffe);
  });

  it("assoit quarante-neuf bots sous quarante-neuf silhouettes, à côté d'une personne", () => {
    const prises = new Set([paireDe(ROSE)]);
    for (let i = 0; i < 49; i++) prises.add(paireDe(figureDeBot(`bot:x#${i}`, prises)));
    assert.equal(prises.size, 50);
    assert.ok(PAIRES.length >= 112);
  });
});

describe("le dessin", () => {
  it("rend un SVG complet, aux identifiants préfixés, sans valeur manquante", () => {
    for (let i = 0; i < 30; i++) {
      const svg = svgDeFigure(figureTiree(`dessin:${i}`), { id: `t${i}`, cadrage: i % 2 ? "serre" : "entier", ombre: true, vivant: true });
      assert.match(svg, /^<svg viewBox="[-\d. ]+"/);
      assert.match(svg, /<\/svg>$/);
      assert.doesNotMatch(svg, /undefined|NaN|null/);
      assert.match(svg, new RegExp(`id="t${i}g"`));
      assert.match(svg, /class="figure-regard"/);
    }
  });

  it("échappe le libellé, seul texte qui ne vient pas du catalogue", () => {
    const svg = svgDeFigure(ROSE, { id: "x", label: 'Rond "rose" <b>' });
    assert.match(svg, /aria-label="Rond &quot;rose&quot; &lt;b>"/);
  });

  it("ne garde de l'identifiant que des lettres et des chiffres", () => {
    assert.match(svgDeFigure(ROSE, { id: ':r1:"><script>' }), /id="r1scriptg"/);
  });
});

describe("des figures vivantes, chacune à son rythme", () => {
  it("le même décalage pour le même joueur, sur tous les écrans", () => {
    assert.equal(decalageDeVie("pierre"), decalageDeVie("pierre"));
  });

  it("une table entière ne cligne pas d'un même geste", () => {
    const noms = ["pierre", "tony", "demo", "bot-bip", "bot-pixel", "bot-boulon", "bot-watt", "bot-circuit"];
    const decalages = noms.map(decalageDeVie);
    for (const d of decalages) assert.ok(d >= 0 && d < 6, `hors de la plage : ${d}`);
    const distincts = new Set(decalages.map((d) => Math.round(d * 4)));
    assert.ok(distincts.size >= 6, `trop de figures en phase : ${decalages.join(", ")}`);
  });
});

describe("la figure sonnée", () => {
  it("porte des yeux en croix, cachés tant qu'elle n'est pas sonnée — un par œil", () => {
    const deux = svgDeFigure(ROSE, { id: "a" });
    assert.match(deux, /class="figure-ko"/);
    assert.equal(deux.match(/figure-ko-croix/g)?.length, 2);
    const cyclope = svgDeFigure({ ...ROSE, yeux: "cyclope" }, { id: "b" });
    assert.equal(cyclope.match(/figure-ko-croix/g)?.length, 1);
  });
});

/**
 * La figure abîmée — celle d'une personne éliminée en royale (Pierre,
 * 14 octobre 2026) : ses accessoires seulement, jamais elle. La coiffe part de
 * travers et se fêle, les verres se fêlent et glissent, le nœud penche ; le
 * corps et le visage restent ceux qu'on a composés, sans cicatrice.
 */
describe("la figure abîmée", () => {
  const LUNETTES: Figure = { ...ROSE, accessoire: "lunettes" };

  it("abîme la coiffe et l'accessoire", () => {
    const intacte = svgDeFigure(LUNETTES, { id: "a" });
    const abimee = svgDeFigure(LUNETTES, { id: "a", abimee: true });
    assert.doesNotMatch(intacte, /figure-abimee/);
    assert.match(abimee, /class="figure-abimee-coiffe"/);
    assert.match(abimee, /class="figure-abimee-accessoire"/);
    assert.match(abimee, /class="figure-felure"/);
  });

  it("ne touche ni au corps ni au visage", () => {
    const corps = (svg: string) => svg.slice(svg.indexOf('<g class="figure-bouge">'), svg.indexOf('<g class="figure-regard">'));
    const intacte = svgDeFigure(LUNETTES, { id: "a" });
    const abimee = svgDeFigure(LUNETTES, { id: "a", abimee: true });
    assert.equal(corps(abimee), corps(intacte));
    assert.match(abimee, /<svg viewBox="[-\d. ]+"/);
    assert.doesNotMatch(abimee, /undefined|NaN|null/);
  });

  it("sans coiffe ni accessoire, il n'y a rien à abîmer — et les taches de rousseur sont sur la peau", () => {
    const nue: Figure = { ...ROSE, coiffe: "aucune", accessoire: "aucun" };
    assert.equal(svgDeFigure(nue, { id: "a", abimee: true }), svgDeFigure(nue, { id: "a" }));
    const rousse: Figure = { ...nue, accessoire: "rousseur" };
    assert.equal(svgDeFigure(rousse, { id: "a", abimee: true }), svgDeFigure(rousse, { id: "a" }));
  });

  it("chaque coiffe et chaque accessoire du catalogue se dessine abîmé", () => {
    for (let i = 0; i < 40; i++) {
      const f = figureTiree(`abimee:${i}`);
      const svg = svgDeFigure(f, { id: `t${i}`, abimee: true });
      assert.match(svg, /<\/svg>$/);
      assert.doesNotMatch(svg, /undefined|NaN|null/);
    }
  });
});

/**
 * Le badge : un drapeau des fiertés, épinglé sur la figure (27 novembre 2026).
 *
 * Dessiné en SVG : la police d'emojis du jeu ne sait rendre ni 🏳️‍🌈 ni 🏳️‍⚧️.
 * Les couleurs vivent dans DRAPEAUX, et le dessin les lit — ces tests vérifient
 * l'un et l'autre : l'ordre des bandes, et que le SVG peint celles-là.
 */
describe("le badge", () => {
  /** Les bandes peintes dans le badge, de haut en bas. */
  const bandesPeintes = (svg: string) => [...svg.matchAll(/class="figure-bande"[^>]*fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]);

  it("est une catégorie de l'atelier, après les six d'origine", () => {
    assert.deepEqual(
      CATEGORIES.map((c) => c.id),
      ["couleur", "forme", "yeux", "bouche", "coiffe", "accessoire", "badge"],
    );
    assert.deepEqual(
      BADGES.map((b) => b.id),
      ["aucun", "arcenciel", "trans", "bi", "pan", "lesbien", "nonbinaire", "ace", "intersexe"],
    );
  });

  it("chaque drapeau a ses bandes dans l'ordre, de haut en bas", () => {
    assert.deepEqual(DRAPEAUX.arcenciel.bandes, ["#e40303", "#ff8c00", "#ffed00", "#008026", "#004dff", "#750787"]);
    // Bleu ciel, rose, blanc, rose, bleu ciel.
    assert.deepEqual(DRAPEAUX.trans.bandes, ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"]);
    // Magenta, lavande, bleu roi, en deux-un-deux.
    assert.deepEqual(DRAPEAUX.bi.bandes, ["#d60270", "#d60270", "#9b4f96", "#0038a8", "#0038a8"]);
    assert.deepEqual(DRAPEAUX.pan.bandes, ["#ff218c", "#ffd800", "#21b1ff"]);
    // De l'orange foncé au rose foncé, le blanc au milieu.
    assert.deepEqual(DRAPEAUX.lesbien.bandes, ["#d52d00", "#ff9a56", "#ffffff", "#d362a4", "#a30262"]);
    assert.deepEqual(DRAPEAUX.nonbinaire.bandes, ["#fcf434", "#ffffff", "#9c59d1", "#2c2c2c"]);
    assert.deepEqual(DRAPEAUX.ace.bandes, ["#000000", "#a3a3a3", "#ffffff", "#800080"]);
    // Un champ jaune, et un anneau violet au centre.
    assert.deepEqual(DRAPEAUX.intersexe.bandes, ["#ffd800"]);
    assert.equal(DRAPEAUX.intersexe.anneau, "#7902aa");
  });

  it("chaque badge du catalogue a son drapeau, et le dessin en peint les bandes dans cet ordre", () => {
    for (const b of BADGES) {
      const svg = svgDeFigure({ ...ROSE, badge: b.id }, { id: "x" });
      if (b.id === "aucun") {
        assert.doesNotMatch(svg, /figure-badge/);
        continue;
      }
      const drapeau = DRAPEAUX[b.id];
      assert.ok(drapeau, `${b.id} n'a pas de drapeau`);
      assert.match(svg, /class="figure-badge"/, b.id);
      assert.deepEqual(bandesPeintes(svg), drapeau.bandes, b.id);
      assert.equal(svg.match(/class="figure-anneau"[^>]*stroke="(#[0-9a-f]{6})"/)?.[1], drapeau.anneau, b.id);
      assert.doesNotMatch(svg, /undefined|NaN|null/, b.id);
    }
  });

  it("se dessine sur chaque forme, dans chaque cadrage", () => {
    for (const forme of FORMES) {
      for (const cadrage of ["entier", "serre", "visage", "badge"] as const) {
        const svg = svgDeFigure({ ...ROSE, forme: forme.id, badge: "trans" }, { id: "x", cadrage });
        assert.match(svg, /^<svg viewBox="[-\d. ]+"/, `${forme.id}, ${cadrage}`);
        assert.doesNotMatch(svg, /undefined|NaN|null/, `${forme.id}, ${cadrage}`);
      }
    }
  });

  it("sans badge, une figure s'écrit comme avant — six champs —, et avec, en prend un septième", () => {
    assert.equal(encoderFigure(ROSE), "fig:ff5fa8.rond.tarte.sourire.couronne.aucun");
    const fiere: Figure = { ...ROSE, badge: "trans" };
    assert.equal(encoderFigure(fiere), "fig:ff5fa8.rond.tarte.sourire.couronne.aucun.trans");
    assert.deepEqual(lireFigure(encoderFigure(fiere)), fiere);
    // Une figure gardée avant le badge se relit, sans badge.
    assert.deepEqual(lireFigure("fig:ff5fa8.rond.tarte.sourire.couronne.aucun"), ROSE);
  });

  it("refuse un badge inconnu, et « aucun » écrit en toutes lettres : une figure n'a qu'une écriture", () => {
    assert.equal(lireFigure("fig:ff5fa8.rond.tarte.sourire.couronne.aucun.licorne"), null);
    assert.equal(lireFigure("fig:ff5fa8.rond.tarte.sourire.couronne.aucun.aucun"), null);
    assert.equal(lireFigure("fig:ff5fa8.rond.tarte.sourire.couronne.aucun.trans.trans"), null);
  });

  it("se dit au lecteur d'écran", () => {
    assert.equal(decrireFigure({ ...ROSE, badge: "bi" }), "Rond rose, couronne, drapeau bisexuel");
    assert.equal(decrireFigure(ROSE), "Rond rose, couronne");
  });

  it("ne s'abîme pas avec la figure : on ne fêle pas un drapeau", () => {
    const fiere: Figure = { ...ROSE, coiffe: "aucune", badge: "arcenciel" };
    assert.equal(svgDeFigure(fiere, { id: "a", abimee: true }), svgDeFigure(fiere, { id: "a" }));
  });

  it("une figure tirée n'en porte jamais — un bot, une partie d'avant — et « Au hasard » garde le sien", () => {
    for (let i = 0; i < 60; i++) assert.equal(figureTiree(`badge:${i}`).badge, "aucun");
    const fiere: Figure = { ...ROSE, badge: "pan" };
    for (let i = 0; i < 10; i++) assert.equal(figureAuHasard(fiere).badge, "pan");
    assert.equal(figureAuHasard(null).badge, "aucun");
  });
});

/**
 * Des boucles d'oreilles, des paillettes, du maquillage : pour toutes les
 * figures, comme le reste du catalogue — rien n'y est réservé à un genre.
 */
describe("les accessoires ajoutés", () => {
  it("sont au catalogue", () => {
    const ids: string[] = ACCESSOIRES.map((a) => a.id);
    for (const id of ["boucles", "paillettes", "maquillage"]) assert.ok(ids.includes(id), id);
  });

  it("se dessinent sur chaque forme et chaque paire d'yeux, abîmés ou non", () => {
    for (const accessoire of ["boucles", "paillettes", "maquillage"] as const) {
      for (const forme of FORMES) {
        for (const yeux of YEUX) {
          for (const abimee of [false, true]) {
            const svg = svgDeFigure({ ...ROSE, forme: forme.id, yeux: yeux.id, accessoire }, { id: "x", abimee });
            assert.match(svg, /<\/svg>$/);
            assert.doesNotMatch(svg, /undefined|NaN|null/, `${accessoire}, ${forme.id}, ${yeux.id}`);
          }
        }
        assert.notEqual(
          svgDeFigure({ ...ROSE, forme: forme.id, accessoire }, { id: "x" }),
          svgDeFigure({ ...ROSE, forme: forme.id }, { id: "x" }),
          `${accessoire} ne dessine rien sur ${forme.id}`,
        );
      }
    }
  });

  it("les paillettes et le maquillage sont sur la peau : ils ne s'abîment pas", () => {
    for (const accessoire of ["paillettes", "maquillage"] as const) {
      const f: Figure = { ...ROSE, coiffe: "aucune", accessoire };
      assert.equal(svgDeFigure(f, { id: "a", abimee: true }), svgDeFigure(f, { id: "a" }), accessoire);
    }
  });

  it("« Au hasard » peut les tirer", () => {
    // Un hasard toujours au bout de la liste : la dernière coiffe, le dernier accessoire.
    assert.equal(figureAuHasard(null, () => 0.99).accessoire, ACCESSOIRES[ACCESSOIRES.length - 1].id);
  });

  it("une figure tirée garde son visage d'une version à l'autre : les ajouts n'entrent pas dans le tirage", () => {
    // Relevées avant l'ajout des boucles, des paillettes, du maquillage et du
    // badge : l'historique et les bots ne changent pas de visage.
    const avant: Record<string, string> = {
      "joueur:tony": "fig:ff5fa8.rond.cyclope.rire.aucune.aucun",
      "joueur:pierre": "fig:ff8f6b.etoile.paupieres.chat.aucune.aucun",
      "emoji:renard": "fig:fff1d6.fantome.cyclope.crocs.haut.noeud",
      "emoji:panda": "fig:ff5fa8.bonbon.cyclope.lapin.helice.aucun",
      "bot:bip": "fig:ff8f6b.rond.chat.langue.cornes.rousseur",
      "joueur:0": "fig:3b4466.fantome.manga.moue.casquette.aucun",
      "joueur:1": "fig:ff5a63.goutte.tarte.lapin.cornes.echarpe",
      "joueur:2": "fig:ff5fa8.rond.manga.sourire.casquette.echarpe",
      "joueur:3": "fig:e8dcff.nuage.cyclope.sourire.bonnet.soleil",
      "joueur:4": "fig:a46bff.rond.manga.oh.beret.lunettes",
      "joueur:5": "fig:ff5a63.goutte.paupieres.moue.casquette.moustache",
      "joueur:6": "fig:ff5a63.oeuf.paupieres.rire.casquette.rousseur",
      "joueur:7": "fig:ff5fa8.etoile.paupieres.langue.helice.aucun",
    };
    for (const [graine, texte] of Object.entries(avant)) assert.equal(encoderFigure(figureTiree(graine)), texte, graine);
    assert.equal(encoderFigure(figureDeBot("bot:watt", new Set())), "fig:2ee6c8.goutte.chat.oh.aucune.aucun");
    assert.equal(encoderFigure(figureDe("tigre", "x")), "fig:e8dcff.fantome.points.langue.beret.moustache");
    // Et le dernier accessoire qu'un tirage peut donner reste les taches de rousseur.
    assert.equal(figureTiree("", () => 0.99).accessoire, "rousseur");
  });
});
