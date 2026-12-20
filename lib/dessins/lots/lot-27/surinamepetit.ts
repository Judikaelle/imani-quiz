/* cf731746-88bc-4bed-83e9-331ac3c40277 — Quel est le plus petit État indépendant d'Amérique du Sud par la superficie ? → Le Suriname. Le nord-est du continent, frontières en pointillé : la Guyane, plus petite encore, se grise — elle est française —, puis le Suriname s'allume entre elle et le Guyana. */
import { aLaDemande, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "surinamepetit";

// Projection simple : x suit la longitude × cos 4°, y suit −latitude ; de 10° N à 2° S.
type LL = readonly (readonly [number, number])[];
const K = 20, COS = Math.cos((4 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon + 56) * COS * K, 14 + (10 - lat) * K];
const geo = (pts: LL) => pts.map(pr);

// La côte, de mémoire (latitude, longitude), du Venezuela à l'embouchure de l'Amazone, refermée hors du cadre.
const COTE: LL = [
  [10.6, -67], [10.6, -64.0], [10.7, -62.5], [10.0, -61.8], [9.0, -61.0], [8.55, -59.99], [7.8, -59.0], [7.0, -58.5], [6.8, -58.15],
  [6.3, -57.5], [5.95, -57.15], [5.95, -56.5], [5.9, -55.15], [5.95, -54.5], [5.75, -53.97], [5.5, -53.5], [5.16, -52.65], [4.93, -52.33],
  [4.6, -51.9], [4.35, -51.65], [2.9, -50.9], [1.7, -49.9], [0.5, -50.0], [0.03, -51.07], [-0.2, -48.4], [-0.8, -47.0], [-1.5, -43],
];
const CONTINENT = geo([...COTE, [-4, -43], [-4, -67]]);
const ENCADRE = (pts: [number, number][], m = 2): [number, number, number, number] => [
  Math.min(...pts.map((p) => p[0])) - m, Math.min(...pts.map((p) => p[1])) - m, Math.max(...pts.map((p) => p[0])) + m, Math.max(...pts.map((p) => p[1])) + m,
];
// Les frontières (latitude, longitude).
const VE_GY: LL = [[8.55, -59.99], [8.0, -60.05], [7.2, -60.55], [6.9, -61.15], [6.1, -61.4], [5.2, -60.73]];
const GY_BR: LL = [[5.2, -60.73], [4.0, -59.6], [2.0, -59.8], [1.3, -58.8], [2.0, -57.0], [1.9, -56.5]];
const GY_SR: LL = [[5.95, -57.15], [5.0, -57.35], [4.0, -57.9], [3.2, -57.75], [2.4, -57.05], [1.9, -56.5]];
const SR_BR: LL = [[1.9, -56.5], [2.0, -55.9], [2.2, -55.0], [2.3, -54.6]];
const SR_GF: LL = [[5.75, -53.97], [5.0, -54.4], [4.0, -54.4], [3.5, -54.0], [2.8, -54.2], [2.3, -54.6]];
const GF_BR: LL = [[2.3, -54.6], [2.2, -52.9], [3.3, -52.4], [4.35, -51.65]];
const rebours = (p: LL): LL => [...p].reverse();
const SURINAME = geo([[5.95, -57.15], [5.95, -56.5], [5.9, -55.15], [5.95, -54.5], ...SR_GF, ...rebours(SR_BR).slice(1), ...rebours(GY_SR).slice(1, -1)]);
const GUYANE = geo([[5.75, -53.97], [5.5, -53.5], [5.16, -52.65], [4.93, -52.33], [4.6, -51.9], ...rebours(GF_BR).slice(0, -1), ...rebours(SR_GF).slice(0, -1)]);
const GUYANA = geo([[8.55, -59.99], [7.8, -59.0], [7.0, -58.5], [6.8, -58.15], [6.3, -57.5], ...GY_SR, ...rebours(GY_BR).slice(1), ...rebours(VE_GY).slice(1, -1)]);

// Les superficies du tracé, en km² (un degré de latitude fait 111,2 km) : le Suriname (~164 000) doit rester entre
// le Guyana, plus vaste (~215 000), et la Guyane, plus petite (~84 000).
const aire = (pts: [number, number][]) => {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return (Math.abs(s) / 2) * (111.2 / K) ** 2;
};
const [A_SR, A_GF, A_GY] = [aire(SURINAME), aire(GUYANE), aire(GUYANA)];
if (!(A_GF < A_SR && A_SR < A_GY) || Math.abs(A_SR / 164000 - 1) > 0.15 || Math.abs(A_GF / 84000 - 1) > 0.15 || Math.abs(A_GY / 215000 - 1) > 0.15)
  throw new Error(`surinamepetit : superficies ${A_SR.toFixed(0)}, ${A_GF.toFixed(0)}, ${A_GY.toFixed(0)} km²`);

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (les dernières recouvrent les premières),
// et sa distance au plus proche changement de zone (chanfrein, deux passes).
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
// 0 la mer, 1 la terre, 2 la Guyane, 3 le Suriname.
const CARTE = aLaDemande(() => raster([CONTINENT, GUYANE, SURINAME]));
const dansLeCadre = (x: number, y: number) => x > 4 && x < 356 && y > 4 && y < 236;
// La carte s'efface vers le sud et l'ouest : seule la région utile se dessine.
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const fondu = (x: number, y: number) => lisse(4, 40, x) * lisse(238, 190, y);

// « France » dans la Guyane, « Suriname » en mer, au-dessus de sa côte.
const ETIQUETTE_GF = pr([3.75, -52.9]), ETIQUETTE_SR = pr([7.0, -55.6]);
const libre = (x: number, y: number) => !(Math.abs(x - ETIQUETTE_GF[0]) < 26 && Math.abs(y - ETIQUETTE_GF[1]) < 8);

/** Une zone : serrée le long de son bord, clairsemée dedans. */
function zone(P: Pinceau, z: number, c: Couleur, fond: number, boite: [number, number, number, number]) {
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === z && libre(x, y), boite, {
    d: 1.45,
    r: (x, y) => (CARTE().bord(x, y) < 1.6 ? 0.85 : 0.65),
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 2.2),
    t: (x) => (0.3 * (x - boite[0])) / (boite[2] - boite[0]),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : le continent, sa côte en gris, et les frontières des trois Guyanes en pointillé.
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) > 0, [4, 4, 356, 236], {
    d: 2,
    r: (x, y) => (CARTE().bord(x, y) < 1.6 && distBord(x, y, CONTINENT) < 1.6 ? 0.75 : 0.55),
    c: (x, y) => (CARTE().bord(x, y) < 1.6 && distBord(x, y, CONTINENT) < 1.6 ? "gris" : "pale"),
    proba: (x, y) => (0.12 + 0.88 * Math.exp(-CARTE().bord(x, y) / 1.5)) * fondu(x, y),
  });
  for (const f of [VE_GY, GY_BR, GY_SR, SR_BR, SR_GF, GF_BR]) P.trace(geo(f), { pas: 3.2, r: 0.7, c: "gris", t0: 0, t1: 0.2 });
  // La Guyane, plus petite encore : mais elle est française, pas un État.
  P.etape("faux");
  zone(P, 2, "gris", 0.3, ENCADRE(GUYANE));
  P.texte(ETIQUETTE_GF[0], ETIQUETTE_GF[1], "France", { police: "sans", gras: true, taille: 13, c: "encre" });
  // Le Suriname.
  P.etape("carillon");
  zone(P, 3, "rose", 0.3, ENCADRE(SURINAME));
  P.texte(ETIQUETTE_SR[0], ETIQUETTE_SR[1], "Suriname", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le Suriname bat doucement, sur place.
const CENTRE_SR = pr([4.0, -55.9]);
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const s = 0.03 * Math.max(0, Math.sin(t * 2.2)) ** 2;
  return [(p.x - CENTRE_SR[0]) * s, (p.y - CENTRE_SR[1]) * s, 1, 1];
};
