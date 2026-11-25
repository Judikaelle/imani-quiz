/* 63d93370-b4f7-403d-b071-b2bdeba03064 — Quel embranchement du règne animal, qui regroupe insectes, arachnides et crustacés, compte le plus d'espèces décrites ? → Les arthropodes. Un insecte aux six pattes articulées, et cent points pour les espèces animales connues : vingt en gris, puis les arthropodes qui montent rang par rang, quatre-vingts en rose. */
import { forme, proche, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "bioarthropodes";
// L'insecte, vu de dessus.
const IX = 82;
const ABDOMEN = { y: 128, rx: 25, ry: 36 }, THORAX = { y: 84, rx: 17, ry: 12 }, TETE = { y: 64, r: 9 };
const dansEllipse = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const dansCorps = (x: number, y: number) =>
  dansEllipse(IX, ABDOMEN.y, ABDOMEN.rx, ABDOMEN.ry)(x, y) || dansEllipse(IX, THORAX.y, THORAX.rx, THORAX.ry)(x, y) || Math.hypot(x - IX, y - TETE.y) <= TETE.r;
// Six pattes, chacune en deux segments : l'attache, l'articulation, le bout.
const PATTES = [-1, 1].flatMap((s) =>
  [
    { y: 86, ax: 34, ay: -16, bx: 10, by: -20 },
    { y: 94, ax: 38, ay: 2, bx: 8, by: 22 },
    { y: 102, ax: 32, ay: 14, bx: 12, by: 34 },
  ].map(({ y, ax, ay, bx, by }) => {
    const a: [number, number] = [IX + s * 12, y];
    const j: [number, number] = [a[0] + s * ax, a[1] + ay];
    return { a, j, b: [j[0] + s * bx, j[1] + by] as [number, number], s };
  }),
);
// Cent espèces : dix rangs de dix ; les deux du haut en gris, les huit du bas en rose.
const GX = 192, GY = 28, PAS = 14.5;
const RANG = (r: number) => Array.from({ length: 10 }, (_, k): [number, number] => [GX + k * PAS, GY + r * PAS]);

export const dessin: Dessin = (P) => {
  // L'insecte : le corps, puis les six pattes articulées et les antennes.
  P.etape("souffle");
  forme(P, dansCorps, [IX - 26, TETE.y - TETE.r, IX + 26, ABDOMEN.y + ABDOMEN.ry], "vert", { d: 1.5, fond: 0.3 });
  P.ligne(IX, THORAX.y + THORAX.ry + 1, IX, ABDOMEN.y + ABDOMEN.ry - 2, { pas: 1.6, r: 0.6, c: "vert" });
  PATTES.forEach(({ a, j, b }) => {
    P.ligne(a[0], a[1], j[0], j[1], { pas: 1.8, r: 0.9, c: "encre" });
    P.ligne(j[0], j[1], b[0], b[1], { pas: 1.8, r: 0.75, c: "encre" });
    P.point(j[0], j[1], 1.6, "encre");
  });
  for (const s of [-1, 1]) P.trace([[IX + s * 4, TETE.y - 7], [IX + s * 12, TETE.y - 26], [IX + s * 24, TETE.y - 34]], { pas: 1.8, r: 0.6, c: "encre" });
  // Les vingt autres espèces sur cent : tout le reste du règne animal.
  P.etape("goutte");
  [0, 1].forEach((r) => RANG(r).forEach(([x, y], k) => P.bille(x, y, 4, "gris", 0.008 * k)));
  // Les arthropodes : huit rangs, de bas en haut.
  for (let r = 9; r >= 2; r--) {
    P.etape(r === 2 ? "carillon" : "tic");
    RANG(r).forEach(([x, y], k) => P.bille(x, y, 4, "rose", 0.008 * k));
  }
  P.texte(GX + 4.5 * PAS, 200, "plus de 80 %", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// L'insecte marche, ses pattes en trépied (trois d'un côté, trois de l'autre) ; les rangs roses s'allument de bas en haut.
const ATTACHES = PATTES.map(({ a, j }) => [(a[0] + j[0]) / 2, (a[1] + j[1]) / 2]);
export const vie: Vie = (p, _i, t) => {
  if (p.c === "encre" && p.e === 1 && !dansCorps(p.x, p.y) && p.y > TETE.y - 4) {
    const k = proche(p.x, p.y, ATTACHES);
    const { a, s } = PATTES[k];
    const phase = (k % 3) + (s > 0 ? 1 : 0);
    return [...tourne(p, a[0], a[1], 0.14 * Math.sin(t * 3 + Math.PI * phase)), 1, 1];
  }
  if (p.c === "rose") {
    const r = Math.round((p.y - GY) / PAS);
    return [0, 0, r === 9 - (Math.floor(t * 2.5) % 8) ? 1.35 : 1, 1];
  }
  return [0, 0, 1, 1];
};
