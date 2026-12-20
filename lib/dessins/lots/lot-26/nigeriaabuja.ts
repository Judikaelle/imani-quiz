/* dc09625b-cdad-432c-b971-6b897dff79d9 — Abuja est la capitale de quel pays ? → Nigeria. La carte du Nigeria, sa moitié nord puis sa moitié sud, et Abuja qui s'allume en rose au centre du pays, sur la ligne qui les partage (l'information réécrite du lot 03 : un site neutre, au centre, entre le nord et le sud). */
import { aLaDemande, etoile, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "nigeriaabuja";

type LatLon = [number, number];
// Projection simple : x suit la longitude × cos 9°, y suit −latitude ; 18 unités par degré.
const K = 18, COS = Math.cos((9 * Math.PI) / 180);
const pr = ([lat, lon]: LatLon): [number, number] => [180 + (lon - 8.7) * COS * K, 118 - (lat - 9.08) * K];

// Le Nigeria, de mémoire : la côte, le Cameroun, le lac Tchad, le Niger, le Bénin.
const NIGERIA: LatLon[] = [
  [6.37, 2.7], [6.45, 3.4], [6.1, 4.4], [5.2, 5.1], [4.3, 6.1], [4.4, 7.0], [4.5, 8.0], [4.6, 8.6], [5.9, 9.4], [6.6, 10.6], [7.1, 11.3],
  [8.0, 11.9], [8.8, 12.4], [9.5, 13.1], [10.3, 13.8], [11.0, 13.9], [11.8, 14.6], [12.6, 14.5], [13.1, 14.1], [13.6, 13.4], [13.1, 12.2],
  [12.9, 10.8], [13.3, 9.0], [13.2, 7.8], [13.7, 6.5], [13.9, 5.0], [13.6, 4.1], [13.0, 3.6], [11.7, 3.6], [10.0, 3.4], [9.1, 2.7], [8.0, 2.7], [7.0, 2.75],
];
// La côte, du Bénin au Cameroun : le golfe de Guinée la longe.
const COTE = NIGERIA.slice(0, 8).map(pr);
const P_NIG = NIGERIA.map(pr);
// Abuja (9,06° N, 7,49° E) : sa latitude coupe le pays en deux moitiés presque égales, de 4,3° à 13,9° N.
const [AX, AY] = pr([9.06, 7.49]);

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (remplissage par lignes), et sa distance au bord (chanfrein).
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly (readonly [number, number])[])[]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((poly, z) => {
    for (let j = 0; j < H; j++) {
      const y = (j + 0.5) / RES;
      const xs: number[] = [];
      for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
        const [xi, yi] = poly[i];
        const [xk, yk] = poly[k];
        if (yi > y !== yk > y) xs.push(((xk - xi) * (y - yi)) / (yk - yi) + xi);
      }
      xs.sort((a, b) => a - b);
      for (let m = 0; m + 1 < xs.length; m += 2)
        for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) zone[j * W + i] = z + 1;
    }
  });
  const bord = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const z = zone[j * W + i];
      if ((i > 0 && zone[j * W + i - 1] !== z) || (i < W - 1 && zone[j * W + i + 1] !== z) || (j > 0 && zone[(j - 1) * W + i] !== z) || (j < H - 1 && zone[(j + 1) * W + i] !== z)) bord[j * W + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let v = bord[j * W + i];
      if (i > 0) v = Math.min(v, bord[j * W + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, bord[(j - 1) * W + i] + 1);
        if (i > 0) v = Math.min(v, bord[(j - 1) * W + i - 1] + D);
        if (i < W - 1) v = Math.min(v, bord[(j - 1) * W + i + 1] + D);
      }
      bord[j * W + i] = v;
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      let v = bord[j * W + i];
      if (i < W - 1) v = Math.min(v, bord[j * W + i + 1] + 1);
      if (j < H - 1) {
        v = Math.min(v, bord[(j + 1) * W + i] + 1);
        if (i < W - 1) v = Math.min(v, bord[(j + 1) * W + i + 1] + D);
        if (i > 0) v = Math.min(v, bord[(j + 1) * W + i - 1] + D);
      }
      bord[j * W + i] = v;
    }
  const cellule = (x: number, y: number) => Math.min(H - 1, Math.max(0, Math.floor(y * RES))) * W + Math.min(W - 1, Math.max(0, Math.floor(x * RES)));
  return { zone: (x: number, y: number) => zone[cellule(x, y)], bord: (x: number, y: number) => bord[cellule(x, y)] / RES };
}
const CARTE = aLaDemande(() => raster([P_NIG]));
const BOITE: [number, number, number, number] = [
  Math.min(...P_NIG.map((p) => p[0])) - 1, Math.min(...P_NIG.map((p) => p[1])) - 1, Math.max(...P_NIG.map((p) => p[0])) + 1, Math.max(...P_NIG.map((p) => p[1])) + 1,
];
// Les étiquettes : le pays dans sa moitié nord, la capitale à droite de son étoile.
const NOM_X = 196, NOM_Y = 72;
const libre = (x: number, y: number) => !(Math.abs(x - NOM_X) < 40 && Math.abs(y - NOM_Y) < 11) && !(x > AX + 9 && x < AX + 62 && y > AY + 4 && y < AY + 26);
// Une moitié : un bord serré, et la ligne de partage aussi.
const moitie = (nord: boolean) => ({
  dedans: (x: number, y: number) => CARTE().zone(x, y) === 1 && (nord ? y < AY - 1.2 : y > AY + 1.2) && libre(x, y),
  proba: (x: number, y: number) => 0.2 + 0.8 * Math.exp(-Math.min(CARTE().bord(x, y), Math.abs(y - AY)) / 2.2),
});

export const dessin: Dessin = (P) => {
  // Le décor : le golfe de Guinée, deux lignes de vagues sous la côte.
  for (const dy of [9, 17])
    P.trace(COTE.map(([x, y], k): [number, number] => [x + 2, y + dy + 1.5 * Math.sin(k * 1.7 + dy)]), { pas: 2.6, r: 0.55, c: "bleu" });
  // Le pays, par son contour.
  P.etape("goutte");
  P.trace(P_NIG, { ferme: true, pas: 1.5, r: 0.8, c: "encre", t0: 0, t1: 0.3 });
  P.texte(NOM_X, NOM_Y, "Nigeria", { police: "sans", gras: true, taille: 18, c: "encre" });
  // Le nord, plus sec.
  P.etape("souffle");
  const n = moitie(true);
  P.semer(n.dedans, [BOITE[0], BOITE[1], BOITE[2], AY], { d: 1.45, r: 0.68, c: "orange", proba: n.proba, t: (_x, y) => (0.3 * (AY - y)) / 90 });
  // Le sud, plus vert.
  P.etape("souffle");
  const s = moitie(false);
  P.semer(s.dedans, [BOITE[0], AY, BOITE[2], BOITE[3]], { d: 1.45, r: 0.68, c: "vert", proba: s.proba, t: (_x, y) => (0.3 * (y - AY)) / 90 });
  // Abuja, au centre, sur la ligne de partage.
  P.etape("carillon");
  etoile(P, AX, AY, 10, "rose");
  P.texte(AX + 12, AY + 15, "Abuja", { police: "sans", gras: true, taille: 17, c: "rose", aligne: "left" });
};

// L'étoile d'Abuja bat ; les deux moitiés respirent autour d'elle.
export const vie: Vie = vies.selon(
  [(p) => p.e === 4, (p, _i, t) => { const s = 0.12 * Math.max(0, Math.sin(t * 2.6)); return [(p.x - AX) * s, (p.y - AY) * s, 1, 1]; }],
  [(p) => p.e === 2 || p.e === 3, vies.respire(AX, AY, { ampl: 0.012, v: 1.3 })],
);
