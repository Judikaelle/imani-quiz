/* 1e4239b4-6bd6-4caf-9fde-122ef39c043f — La drépanocytose (anémie falciforme) résulte d'une mutation ponctuelle touchant quelle protéine ? → L'hémoglobine du sang. Un globule rouge rond, baigné d'oxygène ; à côté, sans oxygène, le même tordu en faucille, l'hémoglobine S prise en fibres à l'intérieur. */
import { dist, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drepanofaucille";
// Le globule normal : un disque creusé au milieu, vu de face.
const GX = 92, GY = 116, GR = 46;
// La faucille : un disque moins le même disque remonté un peu de biais — un croissant aux pointes fines.
const FX = 262, FY = 92, R = 60, IX = 270, IY = 64;
const dansFaucille = (x: number, y: number) => dist(x, y, FX, FY) <= R && dist(x, y, IX, IY) > R;
// La direction du ventre du croissant, à l'opposé du disque retiré.
const VENTRE = Math.atan2(FY - IY, FX - IX);
// L'oxygène autour du globule normal.
const O2: [number, number][] = Array.from({ length: 12 }, (_, k) => {
  const a = (k / 12) * 2 * Math.PI + 0.3, r = GR + 12 + (k % 3) * 5;
  return [GX + r * Math.cos(a), GY + r * Math.sin(a) * 0.9];
});
export const dessin: Dessin = (P) => {
  // Le décor : le passage de l'un à l'autre.
  P.ligne(152, 116, 186, 116, { pas: 3, r: 0.8, c: "pale" });
  P.trace([[180, 110], [187, 116], [180, 122]], { pas: 2.4, r: 0.8, c: "pale" });
  // Le globule rouge, rond, et l'oxygène autour.
  P.etape("souffle");
  P.disque(GX, GY, GR, {
    d: 1.35,
    r: (x, y) => { const q = dist(x, y, GX, GY) / GR; return q > 0.78 ? 0.9 : q > 0.45 ? 0.75 : 0.55; },
    c: "rouge",
    proba: (x, y) => { const q = dist(x, y, GX, GY) / GR; return q > 0.86 ? 1 : q > 0.5 ? 0.6 : 0.16; },
  });
  O2.forEach(([x, y]) => P.bille(x, y, 2.6, "bleu", 0));
  P.texte(GX, GY - GR - 30, "O₂", { police: "sans", gras: true, taille: 14, c: "bleu" });
  // Sans oxygène : la faucille.
  P.etape("faux");
  P.semer(dansFaucille, [FX - R, FY - R, FX + R, FY + R], {
    d: 1.4,
    r: 0.8,
    c: "rouge",
    proba: (x, y) => (!dansFaucille(x + 2.6, y) || !dansFaucille(x - 2.6, y) || !dansFaucille(x, y + 2.6) || !dansFaucille(x, y - 2.6) ? 1 : 0.35),
  });
  // L'hémoglobine S, prise en fibres le long de la faucille.
  P.etape("carillon");
  // Des bâtonnets, couchés le long du croissant.
  for (const k of [0.3, 0.5, 0.7]) {
    for (let a = -1.3; a <= 1.3; a += 0.026) {
      if (Math.floor((a + 1.3) / 0.24 + k * 4) % 3 === 2) continue;
      const ox = FX + R * Math.cos(VENTRE + a), oy = FY + R * Math.sin(VENTRE + a);
      const ix = IX + R * Math.cos(VENTRE + a), iy = IY + R * Math.sin(VENTRE + a);
      const x = ox + (ix - ox) * k, y = oy + (iy - oy) * k;
      if (dist(x, y, IX, IY) > R + 2.5 && dist(x, y, FX, FY) < R - 2.5) P.point(x, y, 0.7, "encre", 0.1 * (a + 1.3));
    }
  }
  P.texte(FX, 184, "hémoglobine S", { police: "sans", gras: true, taille: 15, c: "rose" });
};
// Le globule rond roule dans le courant ; la faucille, raidie, ne fait que tanguer.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 1 && p.e !== 2 && p.e !== 3) return [0, 0, 1, 1];
  if (p.e === 1 && p.c === "rouge") return [(p.x - GX) * 0.12 * (Math.cos(t * 1.1) - 1), 0, 1, 1];
  if (p.e === 1) return [0, 2 * Math.sin(t * 1.4 + p.x * 0.05), 1, 1];
  return [...tourne(p, FX, FY + 40, 0.04 * Math.sin(t * 0.9)), 1, 1];
};
