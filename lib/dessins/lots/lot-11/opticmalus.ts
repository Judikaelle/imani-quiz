/* 0b1bbc73-ee87-472d-8c35-0e930daf51e1 — Que décrit la loi de Malus en optique, formulée I = I₀cos²θ ? → L'intensité lumineuse transmise par un polariseur selon son orientation. Une lumière polarisée verticalement traverse un polariseur dont l'axe penche de θ = 60° : il en sort cos²60° = un quart des grains de lumière. */
import { dist, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "opticmalus";

const Y = 138, H = 7;
const CX = 196, R = 48;
// L'angle entre la polarisation (verticale) et l'axe du polariseur.
const THETA = Math.PI / 3;
const AXE: [number, number] = [Math.sin(THETA), -Math.cos(THETA)];
const NORMALE: [number, number] = [-AXE[1], AXE[0]];
const ENTREE = [22, CX - R - 4] as const, SORTIE = [CX + R + 4, 338] as const;
const DENSITE = 2.1;

export const dessin: Dessin = (P) => {
  // Le décor : le chemin du faisceau, à peine marqué.
  for (const s of [-1, 1]) for (const [a, b] of [ENTREE, SORTIE]) P.ligne(a, Y + s * (H + 4), b, Y + s * (H + 4), { pas: 3.4, r: 0.5, c: "pale" });
  // La lumière qui arrive, d'intensité I₀.
  P.etape("souffle");
  P.semer((_x, y) => Math.abs(y - Y) <= H, [ENTREE[0], Y - H, ENTREE[1], Y + H], { d: DENSITE, r: 1, c: () => (P.rng() < 0.3 ? "orange" : "jaune"), t: (x) => (0.3 * (x - ENTREE[0])) / (ENTREE[1] - ENTREE[0]) });
  P.texte(110, Y + 32, "I₀", { police: "titre", taille: 22, c: "encre" });
  // Elle vibre de haut en bas : polarisée verticalement.
  P.etape("goutte");
  P.ligne(56, Y - 28, 56, Y + 28, { pas: 1.4, r: 0.8, c: "encre" });
  for (const s of [-1, 1]) for (const k of [-1, 1]) P.ligne(56, Y + s * 29, 56 + k * 5, Y + s * 23, { pas: 1.1, r: 0.8, c: "encre" });
  // Le polariseur.
  P.etape("souffle");
  forme(P, (x, y) => dist(x, y, CX, Y) <= R, [CX - R, Y - R, CX + R, Y + R], "gris", { d: 1.7, fond: 0.12, e: 2.2 });
  // Ses fentes : son axe, qui penche de θ sur la verticale.
  P.etape("goutte");
  for (let k = -4; k <= 4; k++) {
    const [ox, oy] = [CX + k * 9.5 * NORMALE[0], Y + k * 9.5 * NORMALE[1]];
    const demi = Math.sqrt(Math.max(0, (R - 5) ** 2 - (k * 9.5) ** 2));
    P.ligne(ox - demi * AXE[0], oy - demi * AXE[1], ox + demi * AXE[0], oy + demi * AXE[1], { pas: 1.6, r: 0.7, c: "indigo", t0: 0, t1: 0.15 });
  }
  P.ligne(CX, Y - R - 16, CX, Y, { pas: 3.2, r: 0.75, c: "gris" });
  P.ligne(CX, Y, CX + (R + 16) * AXE[0], Y + (R + 16) * AXE[1], { pas: 3.2, r: 0.9, c: "indigo" });
  for (let j = 0; j <= 16; j++) {
    const a = (THETA * j) / 16;
    P.point(CX + (R + 9) * Math.sin(a), Y - (R + 9) * Math.cos(a), 0.95, "rose", 0.15 + 0.1 * (j / 16));
  }
  P.texte(CX + 26, Y - R - 14, "θ", { police: "titre", taille: 20, c: "rose" });
  // Ce qui passe : cos²θ = un quart, pour θ = 60°.
  P.etape("carillon");
  P.semer((_x, y) => Math.abs(y - Y) <= H, [SORTIE[0], Y - H, SORTIE[1], Y + H], {
    d: DENSITE,
    r: 1,
    c: () => (P.rng() < 0.3 ? "orange" : "jaune"),
    proba: () => Math.cos(THETA) ** 2,
    t: (x) => (0.3 * (x - SORTIE[0])) / (SORTIE[1] - SORTIE[0]),
  });
  P.texte(292, Y + 32, "I₀ cos²θ", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// On tourne le polariseur de 60° jusqu'à 90° et retour : la lumière qui sort
// suit cos²θ, et s'éteint quand l'axe est à l'horizontale.
const ecart = (t: number) => (Math.PI / 12) * (1 - Math.cos(t * 0.7));
export const vie: Vie = (p, _i, t) => {
  const d = ecart(t);
  const tourne = (a: number): [number, number] => {
    const [dx, dy] = [p.x - CX, p.y - Y];
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy];
  };
  if (p.e === 4 && p.c === "indigo") return [...tourne(d), 1, 1];
  if (p.e === 4 && p.c === "rose") return [...tourne((d * Math.atan2(p.x - CX, Y - p.y)) / THETA), 1, 1];
  if (p.e === 5) return [0, 0, 1, Math.cos(THETA + d) ** 2 / Math.cos(THETA) ** 2];
  return [0, 0, 1, 1];
};
