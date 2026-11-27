/* ec2fd6e2-9307-4eae-8d2f-8afd938723bd — Quelles sont les deux fonctions principales du système lymphatique ? → Le drainage des liquides interstitiels vers le sang et la défense immunitaire de l'organisme. Le liquide qui fuit d'un vaisseau sanguin entre les cellules est repris par un vaisseau lymphatique, qui le ramène au sang en passant par un ganglion plein de lymphocytes. */
import { dist, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "biolymphe";

// Le vaisseau sanguin, en haut.
const S0 = 34, S1 = 52;
// Les cellules du tissu, entre les deux.
const CELLULES: [number, number][] = [];
for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) CELLULES.push([42 + k * 34 + (r ? 17 : 0), 86 + r * 30]);
// Les gouttes qui ont fui, dans les interstices.
const GOUTTES: [number, number][] = [[59, 71], [127, 71], [195, 70], [93, 101], [161, 101], [229, 101], [76, 133], [144, 133], [212, 132]];
// Le vaisseau lymphatique : il naît en cul-de-sac à gauche, passe le ganglion, puis remonte au sang.
const LYMPHE: [number, number][] = [[30, 166], [120, 166], [196, 172], [232, 178]];
const SORTIE: [number, number][] = [[268, 178], [300, 168], [318, 130], [320, 90], [320, S1]];
const GX = 250, GY = 178, GRX = 26, GRY = 18;
const GANGLION = (x: number, y: number) => ((x - GX) / GRX) ** 2 + ((y - GY) / GRY) ** 2 <= 1 && !(x > GX - 6 && x < GX + 6 && y < GY - 13);
const LYMPHOS: [number, number][] = [[238, 172], [250, 168], [262, 172], [244, 184], [256, 184], [250, 177], [235, 181], [265, 182]];

function tube(P: Pinceau, pts: [number, number][], c: "vert", t0: number) {
  for (const s of [-1, 1]) {
    const bord = pts.map(([x, y], k): [number, number] => {
      const [ax, ay] = pts[Math.max(0, k - 1)], [bx, by] = pts[Math.min(pts.length - 1, k + 1)];
      const l = Math.hypot(bx - ax, by - ay) || 1;
      return [x - (s * 6 * (by - ay)) / l, y + (s * 6 * (bx - ax)) / l];
    });
    P.trace(bord, { pas: 2, r: 0.8, c, t0, t1: t0 + 0.3 });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : les cellules du tissu.
  for (const [x, y] of CELLULES) P.cercle(x, y, 11, { pas: 2.6, r: 0.55, c: "pale" });
  // Le sang passe en haut.
  P.etape("souffle");
  for (const y of [S0, S1]) P.ligne(20, y, 340, y, { pas: 2, r: 0.9, c: "rouge" });
  for (let k = 0; k < 9; k++) P.disque(36 + k * 36, (S0 + S1) / 2, 4.5, { d: 1.2, r: 0.65, c: "rouge" });
  P.texte(30, S0 - 14, "sang", { aligne: "left", police: "sans", gras: true, taille: 14, c: "rouge" });
  // Du liquide s'en échappe, entre les cellules.
  P.etape("souffle");
  for (const [x, y] of GOUTTES) P.disque(x, y, 3.2, { d: 1, r: 0.6, c: "bleu" });
  // Un vaisseau lymphatique le reprend, et le ramène au sang.
  P.etape("goutte");
  tube(P, LYMPHE, "vert", 0);
  tube(P, SORTIE, "vert", 0.2);
  P.trace([[30, 160], [26, 166], [30, 172]], { pas: 2, r: 0.8, c: "vert" });
  for (let k = 0; k < 6; k++) P.disque(42 + k * 32, 166 + (k > 3 ? (k - 3) * 3 : 0), 2.6, { d: 1, r: 0.6, c: "bleu" });
  // Le ganglion, sur son chemin.
  P.etape("goutte");
  forme(P, GANGLION, [GX - GRX, GY - GRY, GX + GRX, GY + GRY], "vert", { d: 1.4, fond: 0.12 });
  // La réponse : les lymphocytes y montent la garde.
  P.etape("carillon");
  for (const [x, y] of LYMPHOS) P.bille(x, y, 3.4, "rose", 0);
  P.texte(GX, 218, "ganglion", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le liquide suinte et coule ; les lymphocytes s'agitent dans le ganglion.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu" && p.e === 2) {
    const k = GOUTTES.findIndex(([x, y]) => dist(p.x, p.y, x, y) <= 4);
    return [0, 2 * Math.sin(t * 1.8 + k * 0.9), 1, 1];
  }
  if (p.c === "bleu" && p.e === 3) return [2.5 * Math.sin(t * 2 - Math.round((p.x - 42) / 32) * 0.8), 0, 1, 1];
  if (p.c === "rose" && p.e === 5) {
    const k = LYMPHOS.findIndex(([x, y]) => dist(p.x, p.y, x, y) <= 4);
    return [1.1 * Math.sin(t * 3 + k * 2.1), 1.1 * Math.cos(t * 2.6 + k * 1.3), 1, 1];
  }
  return [0, 0, 1, 1];
};
