/* f756d404-44ee-43ec-a0f5-97666dece1c9 — Quel est l'organe qui produit la bile, nécessaire à la digestion des graisses ? → Le foie. Le foie, grande masse, laisse partir sa bile goutte à goutte vers la petite poche de la vésicule, qui se remplit puis la libère dans l'intestin. */
import { aplat, dansPoly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "biofoie";

// Le foie, vu de face : le gros lobe à gauche de l'image, qui s'effile vers la droite.
const FOIE: [number, number][] = [
  [30, 112], [34, 80], [52, 56], [90, 40], [150, 32], [220, 34], [280, 42], [322, 54], [340, 66],
  [326, 76], [290, 84], [250, 94], [216, 104], [206, 102], [186, 118], [160, 134], [128, 148], [96, 152], [64, 146], [42, 132],
];
// La vésicule : une poire penchée sous le foie, le col en haut à droite.
const VC = [130, 180] as const, AX = [Math.cos(-0.7), Math.sin(-0.7)] as const, LA = 25, LB = 11.5;
const axe = (x: number, y: number): [number, number] => {
  const [dx, dy] = [x - VC[0], y - VC[1]];
  return [dx * AX[0] + dy * AX[1], -dx * AX[1] + dy * AX[0]];
};
const dansVesicule = (x: number, y: number) => {
  const [s, n] = axe(x, y);
  // Plus large au fond qu'au col.
  const b = LB * (1 - 0.35 * Math.max(0, s / LA));
  return (s / LA) ** 2 + (n / b) ** 2 <= 1;
};
const COL: [number, number] = [VC[0] + LA * AX[0], VC[1] + LA * AX[1]];
// Les canaux : du foie à la jonction, de la jonction au col, de la jonction à l'intestin.
const SORTIE: [number, number] = [184, 120], JONCTION: [number, number] = [184, 164], DUODENUM: [number, number] = [196, 200];
const CHEMIN: [number, number][] = [SORTIE, JONCTION, COL];
const LONG = [Math.hypot(JONCTION[0] - SORTIE[0], JONCTION[1] - SORTIE[1]), Math.hypot(COL[0] - JONCTION[0], COL[1] - JONCTION[1])];
const surChemin = (u: number): [number, number] => {
  const d = Math.max(0, Math.min(1, u)) * (LONG[0] + LONG[1]);
  const [a, b, L] = d <= LONG[0] ? [CHEMIN[0], CHEMIN[1], LONG[0]] : [CHEMIN[1], CHEMIN[2], LONG[1]];
  const k = d <= LONG[0] ? d / L : (d - LONG[0]) / L;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
const GOUTTES = [0.14, 0.48, 0.82];
const PLEIN = [-LA, -LA + 16, -LA + 30, -LA + 44];

export const dessin: Dessin = (P) => {
  // Le décor : l'intestin, un tube pâle en bas.
  for (const y of [198, 218]) P.ligne(172, y, 336, y, { pas: 3, r: 0.6, c: "pale" });
  P.trace([[172, 198], [162, 202], [159, 208], [162, 214], [172, 218]], { pas: 3, r: 0.6, c: "pale" });

  // Le foie.
  P.etape("souffle");
  aplat(P, FOIE, "rouge", { d: 1.6, r: (x, y) => 0.55 + 0.4 * ((x + y) / 470), fond: 0.07, bord: 3.5 });

  // La vésicule et ses canaux, vides.
  P.etape("goutte");
  P.semer((x, y) => dansVesicule(x, y) && !dansVesicule(x + 2.2, y) || dansVesicule(x, y) && !dansVesicule(x - 2.2, y) || dansVesicule(x, y) && !dansVesicule(x, y + 2.2) || dansVesicule(x, y) && !dansVesicule(x, y - 2.2), [100, 150, 165, 210], { d: 1.1, r: 0.75, c: "gris" });
  P.trace(CHEMIN, { pas: 2, r: 0.7, c: "gris", t0: 0.1, t1: 0.3 });
  P.ligne(...JONCTION, ...DUODENUM, { pas: 2, r: 0.7, c: "gris", t0: 0.3, t1: 0.4 });
  P.texte(68, 200, "vésicule", { police: "sans", gras: true, taille: 14, c: "gris" });

  // La bile, goutte à goutte : chaque goutte remplit un peu la vésicule.
  GOUTTES.forEach((u, k) => {
    P.etape("tic");
    const [gx, gy] = surChemin(u);
    P.semer((x, y) => (y >= gy ? Math.hypot(x - gx, y - gy) <= 5 : Math.abs(x - gx) <= 5 * (1 - (gy - y) / 10) && y >= gy - 10), [gx - 6, gy - 11, gx + 6, gy + 6], { d: 0.95, r: 0.7, c: "vert" });
    P.semer((x, y) => {
      const s = axe(x, y)[0];
      return dansVesicule(x, y) && s >= PLEIN[k] && s < PLEIN[k + 1];
    }, [100, 150, 165, 210], { d: 1.5, r: 0.7, c: "vert", t0: 0.05, t1: 0.2 });
  });

  // Entre deux repas, la vésicule la libère dans l'intestin.
  P.etape("goutte");
  P.ligne(JONCTION[0] + 1.5, JONCTION[1], DUODENUM[0] + 1.5, DUODENUM[1], { pas: 1.6, r: 0.8, c: "vert", t0: 0, t1: 0.15 });
  P.semer((x, y) => y > 200 && y < 216 && x > 182 && x < 270, [182, 200, 270, 216], { d: 2.4, r: 0.7, c: "vert", proba: (x) => Math.exp(-Math.abs(x - 198) / 30), t: (x) => 0.15 + (0.2 * (x - 182)) / 88 });

  // La réponse : c'est le foie qui la fabrique.
  P.etape("carillon");
  P.trace(FOIE, { ferme: true, pas: 2.4, r: 0.9, c: "rose", t0: 0, t1: 0.35 });
  P.texte(150, 86, "foie", { police: "titre", taille: 32, c: "rose" });
};

// La bile coule : les gouttes descendent le canal jusqu'à la vésicule, qui se serre doucement.
export const vie: Vie = (p, _i, t) => {
  const k = p.e - 3;
  if (k >= 0 && k < GOUTTES.length && !dansVesicule(p.x, p.y)) {
    const v = (t * 0.12) % 0.34;
    const [x0, y0] = surChemin(GOUTTES[k]);
    const u = GOUTTES[k] + v > 0.99 ? GOUTTES[k] + v - 1 + 0.01 : GOUTTES[k] + v;
    const [x1, y1] = surChemin(u);
    return [x1 - x0, y1 - y0, 1, 1];
  }
  if (p.e === 2 || (k >= 0 && k < GOUTTES.length)) {
    const s = 0.04 * Math.sin(t * 1.5);
    return [(p.x - VC[0]) * s, (p.y - VC[1]) * s, 1, 1];
  }
  if (p.e === 1 && dansPoly(p.x, p.y, FOIE)) return [0, 0, 1 + 0.12 * Math.max(0, Math.sin(t * 1.5 - p.x / 60)), 1];
  return [0, 0, 1, 1];
};
