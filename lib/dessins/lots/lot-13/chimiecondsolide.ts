/* 75341591-cb77-44c6-9b9e-b6826e9aac11 — Comment appelle-t-on le passage direct de l'état gazeux à l'état solide, sans passer par l'état liquide ? → La condensation solide. La vapeur d'eau, une goutte, un cristal de glace : le chemin habituel passe par la goutte, la flèche rose saute par-dessus, du gaz droit au solide. */
import { aplat, dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "chimiecondsolide";

const SOL = 200;
// Le gaz : des molécules d'eau éparses.
const GX = 64, GY = 132, GR = 44;
// La goutte : un rond, et sa pointe en haut.
const DX = 180, DR = 22, DY = 160, POINTE = 112;
const GOUTTE: [number, number][] = (() => {
  const th = Math.acos(DR / (DY - POINTE));
  const pts: [number, number][] = [[DX, POINTE]];
  for (let k = 0; k <= 40; k++) {
    const a = th + ((2 * Math.PI - 2 * th) * k) / 40;
    pts.push([DX + DR * Math.sin(a), DY - DR * Math.cos(a)]);
  }
  return pts;
})();
// Le cristal de glace : six branches.
const CX = 292, CY = 140, CR = 34;
// L'arc rose : du gaz au cristal, par-dessus la goutte.
const ARC = { de: [84, 92], par: [184, 10], vers: [276, 100] };

function fleche(P: Pinceau, x0: number, x1: number, y: number) {
  P.ligne(x0, y, x1, y, { pas: 2.4, r: 0.9, c: "gris" });
  for (const s of [-1, 1]) P.ligne(x1, y, x1 - 6, y + s * 5, { pas: 2, r: 0.9, c: "gris" });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(22, SOL, 338, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // Le gaz : la vapeur d'eau.
  P.etape("souffle");
  P.disque(GX, GY, GR, { d: 9, r: 1.5, c: "bleu", t: (x, y) => (0.3 * dist(x, y, GX, GY)) / GR });
  // Le chemin habituel passe par le liquide…
  P.etape("goutte");
  fleche(P, 116, 148, DY);
  aplat(P, GOUTTE, "gris", { fond: 0.3, bord: 4 });
  // …puis par le solide.
  P.etape("goutte");
  fleche(P, 212, 250, DY);
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 3;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    P.ligne(CX, CY, CX + CR * ux, CY + CR * uy, { pas: 1.5, r: 0.95, c: "bleu", t0: 0, t1: 0.15 });
    for (const s of [-1, 1]) {
      const b = a + (s * Math.PI) / 3;
      const [mx, my] = [CX + 0.58 * CR * ux, CY + 0.58 * CR * uy];
      P.ligne(mx, my, mx + 10 * Math.cos(b), my + 10 * Math.sin(b), { pas: 1.5, r: 0.8, c: "bleu", t0: 0.1, t1: 0.2 });
    }
  }
  P.disque(CX, CY, 6, { d: 1.2, r: 0.7, c: "bleu" });
  // La condensation solide : du gaz droit au solide, sans la goutte.
  P.etape("carillon");
  const { de, par, vers } = ARC;
  for (let j = 0; j <= 70; j++) {
    const u = j / 70, v = 1 - u;
    P.point(v * v * de[0] + 2 * u * v * par[0] + u * u * vers[0], v * v * de[1] + 2 * u * v * par[1] + u * u * vers[1], 1.05, "rose", 0.3 * u);
  }
  const [tx, ty] = [vers[0] - par[0], vers[1] - par[1]];
  for (const s of [-1, 1]) {
    const a = Math.atan2(ty, tx) + Math.PI + s * 0.5;
    P.ligne(vers[0], vers[1], vers[0] + 10 * Math.cos(a), vers[1] + 10 * Math.sin(a), { pas: 1.5, r: 1, c: "rose", t0: 0.3, t1: 0.3 });
  }
  P.texte(180, 26, "condensation solide", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Les molécules de vapeur s'agitent, le cristal tourne lentement, une lueur court sur la flèche rose.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1, (p, i, t) => [1.6 * Math.sin(t * 2.3 + i * 1.7), 1.6 * Math.cos(t * 1.9 + i * 2.9), 1, 1]],
  [(p) => p.e === 3 && p.c === "bleu", vies.tourne(CX, CY, { v: 0.2 })],
  [(p) => p.e === 4, vies.vague({ v: 110, ampl: 0.9, large: 300 })],
);
