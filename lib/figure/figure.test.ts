import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { svgDeFigure } from "./dessin";
import {
  CATEGORIES,
  decalageDeVie,
  encoderFigure,
  estFigure,
  type Figure,
  figureAuHasard,
  figureDe,
  figureDeBot,
  figureTiree,
  lireFigure,
  memeFigure,
  PAIRES,
  paireDe,
} from "./figure";

const ROSE: Figure = { couleur: "ff5fa8", forme: "rond", yeux: "tarte", bouche: "sourire", coiffe: "couronne", accessoire: "aucun" };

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
