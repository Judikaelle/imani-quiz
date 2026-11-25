/* f64635e5-91c7-4eba-9eda-3fdad917be02 — La loi du déplacement de Wien, formulée en 1893, relie la température d'un corps idéal qui absorbe tout le rayonnement qu'il reçoit à quelle grandeur de son rayonnement ? → La longueur d'onde de son émission maximale. Deux courbes d'émission sur un axe des longueurs d'onde : celle d'un corps à 300 K culmine vers 10 µm, celle du Soleil vers 500 nm, et une flèche rose fait glisser le pic de l'une à l'autre. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "wienpic";

// L'axe des longueurs d'onde, en échelle logarithmique : de 0,1 µm à 100 µm.
const AXE = 188, X0 = 30, DECADE = 100;
const xDe = (microns: number) => X0 + (Math.log10(microns) + 1) * DECADE;
// La forme d'une courbe de Planck, normalisée à 1 sur son pic (u = λ / λmax).
const planck = (u: number) => u ** -5 / (Math.exp(4.965 / u) - 1) / (1 / (Math.exp(4.965) - 1));
const courbe = (pic: number, haut: number) => (x: number) => AXE - haut * planck(10 ** ((x - xDe(pic)) / DECADE));
const SOLEIL = { pic: 0.5, haut: 138 };
const AMBIANT = { pic: 10, haut: 52 };
const yS = courbe(SOLEIL.pic, SOLEIL.haut), yA = courbe(AMBIANT.pic, AMBIANT.haut);
const SX = 50, SY = 42;

const sousLaCourbe = (y: (x: number) => number, x0: number, x1: number) => (px: number, py: number) => px >= x0 && px <= x1 && py <= AXE && py >= y(px);

export const dessin: Dessin = (P) => {
  // Le décor : l'axe des longueurs d'onde.
  P.ligne(X0 - 6, AXE, 336, AXE, { pas: 3, r: 0.7, c: "gris" });
  P.texte(343, AXE, "λ", { police: "sans", taille: 14, c: "gris" });
  // Ce qui nous entoure, vers 300 K : un pic bas, loin dans l'infrarouge.
  P.etape("souffle");
  forme(P, sousLaCourbe(yA, xDe(1.6), xDe(100)), [xDe(1.6), AXE - AMBIANT.haut - 2, xDe(100), AXE], "rouge", { d: 1.7, fond: 0.12, t: (x) => (0.35 * (x - xDe(1.6))) / 200 });
  // Le Soleil, à 5 780 K : un pic haut, vers le visible.
  P.etape("souffle");
  forme(P, sousLaCourbe(yS, xDe(0.13), xDe(4)), [xDe(0.13), AXE - SOLEIL.haut - 2, xDe(4), AXE], "orange", { d: 1.6, fond: 0.12, t: (x) => (0.35 * (x - xDe(0.13))) / 160 });
  P.bille(SX, SY, 8, "jaune", 0.1);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    P.ligne(SX + 12 * Math.cos(a), SY + 12 * Math.sin(a), SX + 17 * Math.cos(a), SY + 17 * Math.sin(a), { pas: 1.6, r: 0.8, c: "orange", t0: 0.15, t1: 0.2 });
  }
  // La réponse : le pic, et son déplacement quand le corps chauffe.
  P.etape("carillon");
  for (const { pic, haut } of [AMBIANT, SOLEIL]) {
    const x = xDe(pic);
    P.ligne(x, AXE - haut - 1, x, AXE, { pas: 3.2, r: 0.75, c: "rose", t0: 0, t1: 0.15 });
    P.bille(x, AXE - haut, 3.6, "rose", 0);
  }
  const [ax, ay, bx, by] = [xDe(AMBIANT.pic) - 8, AXE - AMBIANT.haut - 8, xDe(SOLEIL.pic) + 10, AXE - SOLEIL.haut + 8];
  P.ligne(ax, ay, bx, by, { pas: 2.4, r: 1, c: "rose", t0: 0.1, t1: 0.35 });
  const L = Math.hypot(bx - ax, by - ay), [ux, uy] = [(bx - ax) / L, (by - ay) / L];
  for (const s of [-1, 1]) P.ligne(bx, by, bx - 8 * ux + 5 * uy * s, by - 8 * uy - 5 * ux * s, { pas: 1.6, r: 1, c: "rose", t0: 0.35, t1: 0.4 });
  P.texte(xDe(SOLEIL.pic), AXE + 18, "500 nm", { police: "sans", gras: true, taille: 15, c: "rose" });
  P.texte(xDe(AMBIANT.pic), AXE + 18, "10 µm", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Les rayons du Soleil tournent ; une vague parcourt la flèche et les deux pics.
export const vie: Vie = vies.selon(
  [(p) => p.e === 2 && Math.hypot(p.x - SX, p.y - SY) < 18, vies.tourne(SX, SY, { v: 0.4 })],
  [
    (p) => p.c === "rose",
    (p, _i, t) => {
      // La vague va de droite à gauche, comme le pic quand le corps chauffe.
      const u = p.x - (330 - ((t * 70) % 360));
      return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 120), 1];
    },
  ],
);
