/* 8eb57323-49ba-4419-89b2-2cb985739301 — Quelle capitale, bâtie sur la Vistule, a été détruite à plus de 80 % durant la Seconde Guerre mondiale, avant que sa vieille ville soit reconstruite à l'identique ? → Varsovie. Les façades de la vieille ville, d'abord des plans pâles, puis des moignons gris, puis rebâties en rose, maison par maison, exactement dans leur contour. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "varsoviereb";

const BASE = 188;
type Maison = { x0: number; x1: number; mur: number; toit: number; genre: 0 | 1 | 2 };
const MAISONS: Maison[] = [];
{
  const L = [34, 30, 36, 31, 35, 30, 36, 31, 34];
  const MUR = [104, 92, 112, 98, 88, 108, 96, 114, 100];
  const GENRE: (0 | 1 | 2)[] = [0, 1, 2, 0, 1, 0, 2, 1, 0];
  let x = 31;
  L.forEach((l, k) => {
    MAISONS.push({ x0: x, x1: x + l, mur: BASE - MUR[k], toit: GENRE[k] === 1 ? 10 : 28, genre: GENRE[k] });
    x += l;
  });
}
/** Le contour d'une façade : pignon pointu, attique plat, ou pignon à gradins. */
function contour({ x0, x1, mur, toit, genre }: Maison): [number, number][] {
  const m = (x0 + x1) / 2, l = x1 - x0;
  if (genre === 0) return [[x0, BASE], [x0, mur], [m, mur - toit], [x1, mur], [x1, BASE]];
  if (genre === 1) return [[x0, BASE], [x0, mur], [x0 + l * 0.3, mur], [x0 + l * 0.3, mur - toit], [x1 - l * 0.3, mur - toit], [x1 - l * 0.3, mur], [x1, mur], [x1, BASE]];
  const g = l / 6;
  return [[x0, BASE], [x0, mur], [x0 + g, mur], [x0 + g, mur - 9], [x0 + 2 * g, mur - 9], [x0 + 2 * g, mur - 18], [m - g / 2, mur - 18], [m - g / 2, mur - toit], [m + g / 2, mur - toit], [m + g / 2, mur - 18], [x1 - 2 * g, mur - 18], [x1 - 2 * g, mur - 9], [x1 - g, mur - 9], [x1 - g, mur], [x1, mur], [x1, BASE]];
}
/** Les fenêtres : deux par étage, laissées vides. */
function fenetre({ x0, x1, mur }: Maison, x: number, y: number): boolean {
  const l = x1 - x0;
  for (let e = 0; e < 4; e++) {
    const yf = mur + 10 + e * 20;
    if (yf + 9 > BASE - 6) break;
    for (const u of [0.3, 0.7]) {
      const xf = x0 + l * u;
      if (Math.abs(x - xf) < 3.2 && y > yf && y < yf + 9) return true;
    }
  }
  return false;
}
const CENTRES = MAISONS.map((m) => [(m.x0 + m.x1) / 2, (m.mur + BASE) / 2]);
/**
 * `dansPoly`, à la même réponse, mais vite : les arêtes rangées par bandes horizontales, et un essai ne
 * regarde que celles de sa bande. Les façades se sèment en 390 000 essais.
 */
function dansRapide(pts: readonly (readonly number[])[]): (x: number, y: number) => boolean {
  const NB = 24, ymin = Math.min(...pts.map((p) => p[1])), ymax = Math.max(...pts.map((p) => p[1])), hb = (ymax - ymin) / NB;
  const bande = (y: number) => Math.min(NB - 1, Math.floor((y - ymin) / hb));
  const bandes: (readonly number[])[][] = Array.from({ length: NB }, () => []);
  pts.forEach(([xi, yi], i) => {
    const [xj, yj] = pts[(i + pts.length - 1) % pts.length];
    for (let k = bande(Math.min(yi, yj)); k <= bande(Math.max(yi, yj)); k++) bandes[k].push([xi, yi, xj, yj]);
  });
  return (x, y) => {
    if (y < ymin || y >= ymax) return false;
    let d = false;
    for (const [xi, yi, xj, yj] of bandes[bande(y)]) if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
    return d;
  };
}
const FACADES = MAISONS.map((m) => dansRapide(contour(m)));

export const dessin: Dessin = (P) => {
  // Le décor : la Vistule, et les plans de la vieille ville.
  for (let x = 22; x <= 338; x += 2.4) {
    P.point(x, 206 + 1.5 * Math.sin(x * 0.11), 0.75, "bleu");
    P.point(x + 1.2, 214 + 1.5 * Math.sin(x * 0.11 + 1.6), 0.6, "bleu");
  }
  MAISONS.forEach((m) => P.trace(contour(m), { pas: 2.6, r: 0.6, c: "gris" }));
  // La guerre : il ne reste que des moignons.
  P.etape("tonnerre");
  const ruine = MAISONS.map((m) => {
    const n = 5;
    const h = (BASE - m.mur) * (0.12 + 0.1 * P.rng());
    return Array.from({ length: n + 1 }, (_, k) => [m.x0 + ((m.x1 - m.x0) * k) / n, BASE - h * (0.4 + 0.9 * P.rng())] as [number, number]);
  });
  const hauteurRuine = (k: number, x: number) => {
    const r = ruine[k];
    for (let j = 1; j < r.length; j++) if (x <= r[j][0]) return r[j - 1][1] + ((r[j][1] - r[j - 1][1]) * (x - r[j - 1][0])) / (r[j][0] - r[j - 1][0]);
    return r[r.length - 1][1];
  };
  MAISONS.forEach((m, k) => {
    const dansRuine = dansRapide([[m.x0, BASE], ...ruine[k], [m.x1, BASE]]);
    forme(P, dansRuine, [m.x0, BASE - 60, m.x1, BASE], "gris", { d: 1.4, fond: 0.5 });
  });
  P.texte(180, 230, "> 80 %", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Elle est rebâtie à l'identique, maison par maison, sur ses plans.
  MAISONS.forEach((m, k) => {
    P.etape(k === MAISONS.length - 1 ? "carillon" : "goutte");
    forme(P, (x, y) => FACADES[k](x, y) && y < hauteurRuine(k, x) - 1.5 && !fenetre(m, x, y), [m.x0, m.mur - m.toit - 1, m.x1, BASE], "rose", { d: 1.4, fond: 0.1, t: (_x, y) => (0.3 * (BASE - y)) / (BASE - m.mur + m.toit) });
  });
};

// La Vistule coule ; les façades rebâties s'allument l'une après l'autre.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu", (p, _i, t) => [1.6 * Math.sin(t * 1.4 + p.x * 0.05 + (p.y > 210 ? 1.6 : 0)), 0, 1, 1]],
  [(p) => p.c === "rose", vies.tour(CENTRES, { v: 1.4, ampl: 1.35 })],
);
