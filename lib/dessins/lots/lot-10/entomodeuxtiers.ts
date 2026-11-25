/* 7f675e7e-e737-476d-b710-a4af5ea0314c — Quel est le nom scientifique de la discipline qui étudie les insectes ? → L'entomologie. Un insecte en trois parties, et à côté les espèces animales décrites en trois parts égales : deux tiers d'insectes (rose), un tiers pour tout le reste (gris). */
import { forme, proche, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "entomodeuxtiers";
// L'insecte, vu de dessus : tête, thorax, abdomen, séparés par deux étranglements.
const IX = 78;
const TETE = { y: 50, r: 10 }, THORAX = { y: 82, rx: 15, ry: 14 }, ABDOMEN = { y: 140, rx: 22, ry: 36 };
const dansEllipse = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const dansCorps = (x: number, y: number) =>
  Math.hypot(x - IX, y - TETE.y) <= TETE.r || dansEllipse(IX, THORAX.y, THORAX.rx, THORAX.ry)(x, y) || dansEllipse(IX, ABDOMEN.y, ABDOMEN.rx, ABDOMEN.ry)(x, y);
// Six pattes, toutes sur le thorax, chacune en deux segments.
const PATTES = [-1, 1].flatMap((s) =>
  [
    { y: 74, ax: 26, ay: -14, bx: 8, by: -18 },
    { y: 82, ax: 32, ay: 2, bx: 8, by: 20 },
    { y: 90, ax: 28, ay: 16, bx: 10, by: 32 },
  ].map(({ y, ax, ay, bx, by }) => {
    const a: [number, number] = [IX + s * 12, y];
    const j: [number, number] = [a[0] + s * ax, a[1] + ay];
    return { a, j, b: [j[0] + s * bx, j[1] + by] as [number, number], s };
  }),
);
// Les espèces animales décrites : un disque en trois parts égales.
const CX = 250, CY = 112, R = 84;
const angle = (x: number, y: number) => {
  // 0 en haut, dans le sens des aiguilles d'une montre, de 0 à 1.
  const a = Math.atan2(x - CX, -(y - CY)) / (2 * Math.PI);
  return a < 0 ? a + 1 : a;
};
const GAP = 2.2;
const part = (u0: number, u1: number) => (x: number, y: number) => {
  const d = Math.hypot(x - CX, y - CY);
  if (d > R || d < GAP * 2) return false;
  const u = angle(x, y);
  if (u < u0 || u > u1) return false;
  // Un mince sillon entre les parts.
  const da = Math.min(u - u0, u1 - u) * 2 * Math.PI * d;
  return da > GAP;
};
const BOITE = [CX - R, CY - R, CX + R, CY + R] as const;
export const dessin: Dessin = (P) => {
  // Le décor : le contour du disque.
  P.cercle(CX, CY, R + 4, { pas: 3.4, r: 0.6, c: "pale" });
  // L'insecte : trois parties, six pattes, deux antennes.
  P.etape("souffle");
  forme(P, dansCorps, [IX - 23, TETE.y - TETE.r, IX + 23, ABDOMEN.y + ABDOMEN.ry], "encre", { d: 1.5, fond: 0.25 });
  PATTES.forEach(({ a, j, b }) => {
    P.ligne(a[0], a[1], j[0], j[1], { pas: 1.8, r: 0.9, c: "encre" });
    P.ligne(j[0], j[1], b[0], b[1], { pas: 1.8, r: 0.75, c: "encre" });
    P.point(j[0], j[1], 1.5, "encre");
  });
  for (const s of [-1, 1]) P.trace([[IX + s * 4, TETE.y - 8], [IX + s * 12, TETE.y - 26], [IX + s * 24, TETE.y - 36]], { pas: 1.8, r: 0.6, c: "encre" });
  // Un tiers : tous les autres animaux.
  P.etape("goutte");
  forme(P, part(2 / 3, 1), BOITE, "gris", { d: 1.6, fond: 0.25 });
  // Deux tiers : les insectes.
  P.etape("carillon");
  forme(P, part(0, 2 / 3), BOITE, "rose", { d: 1.6, fond: 0.3 });
  P.texte(CX, 222, "≈ 2/3 des espèces", { police: "sans", gras: true, taille: 16, c: "rose" });
};
// L'insecte marche, ses pattes en trépied ; les deux tiers roses s'allument tour à tour.
const ATTACHES = PATTES.map(({ a, j }) => [(a[0] + j[0]) / 2, (a[1] + j[1]) / 2]);
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1 && !dansCorps(p.x, p.y) && p.y > TETE.y - 4) {
    const k = proche(p.x, p.y, ATTACHES);
    const { a, s } = PATTES[k];
    const phase = (k % 3) + (s > 0 ? 1 : 0);
    return [...tourne(p, a[0], a[1], 0.14 * Math.sin(t * 3 + Math.PI * phase)), 1, 1];
  }
  if (p.c === "rose") {
    const moitie = angle(p.x, p.y) < 1 / 3 ? 0 : 1;
    return [0, 0, moitie === Math.floor(t * 1.2) % 2 ? 1.3 : 1, 1];
  }
  return [0, 0, 1, 1];
};
