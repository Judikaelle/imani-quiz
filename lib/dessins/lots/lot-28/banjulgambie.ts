/* ecb822f2-5c48-43eb-8fb8-b8dfd01f835e — Banjul est la capitale de quel pays ? → Gambie. Le Sénégal, traversé par le fleuve Gambie ; Banjul se pose à son embouchure, puis la Gambie, mince bande le long des deux rives, s'allume au carillon. */
import { distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "banjulgambie";

/**
 * Le champ d'un polygone, calculé une fois sur une grille de demi-unités : `dedans` lit un masque
 * rempli par lignes de balayage, `bord` une distance au bord propagée en deux passes (chanfrein).
 */
const RES = 2;
function champ(pts: readonly (readonly [number, number])[]) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2;
  const x1 = Math.ceil(Math.max(...xs)) + 2, y1 = Math.ceil(Math.max(...ys)) + 2;
  const W = (x1 - x0) * RES, H = (y1 - y0) * RES;
  const masque = new Uint8Array(W * H);
  const dist = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++) {
    const y = y0 + (j + 0.5) / RES;
    const coupes: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [[ax, ay], [bx, by]] = [pts[k], pts[i]];
      if (ay > y !== by > y) coupes.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    coupes.sort((a, b) => a - b);
    for (let q = 0; q + 1 < coupes.length; q += 2)
      for (let i = Math.max(0, Math.ceil((coupes[q] - x0) * RES - 0.5)); i < W && x0 + (i + 0.5) / RES < coupes[q + 1]; i++) masque[j * W + i] = 1;
  }
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const m = masque[j * W + i];
      if ((i > 0 && masque[j * W + i - 1] !== m) || (i < W - 1 && masque[j * W + i + 1] !== m) || (j > 0 && masque[(j - 1) * W + i] !== m) || (j < H - 1 && masque[(j + 1) * W + i] !== m)) dist[j * W + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let v = dist[j * W + i];
      if (i > 0) v = Math.min(v, dist[j * W + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, dist[(j - 1) * W + i] + 1);
        if (i > 0) v = Math.min(v, dist[(j - 1) * W + i - 1] + D);
        if (i < W - 1) v = Math.min(v, dist[(j - 1) * W + i + 1] + D);
      }
      dist[j * W + i] = v;
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      let v = dist[j * W + i];
      if (i < W - 1) v = Math.min(v, dist[j * W + i + 1] + 1);
      if (j < H - 1) {
        v = Math.min(v, dist[(j + 1) * W + i] + 1);
        if (i < W - 1) v = Math.min(v, dist[(j + 1) * W + i + 1] + D);
        if (i > 0) v = Math.min(v, dist[(j + 1) * W + i - 1] + D);
      }
      dist[j * W + i] = v;
    }
  const case_ = (x: number, y: number) => {
    const i = Math.floor((x - x0) * RES), j = Math.floor((y - y0) * RES);
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  return {
    boite: [x0, y0, x1, y1] as [number, number, number, number],
    dedans: (x: number, y: number) => {
      const k = case_(x, y);
      return k >= 0 && masque[k] === 1;
    },
    bord: (x: number, y: number) => {
      const k = case_(x, y);
      return k < 0 ? 1e9 : dist[k] / RES;
    },
  };
}

// Projection simple : x suit la longitude × cos 14,2°, y suit −latitude ; 46 unités par degré.
const K = 46, COS = Math.cos((14.2 * Math.PI) / 180);
const pr = (lon: number, lat: number): [number, number] => [34 + (lon + 17.6) * K * COS, 12 + (16.75 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lon, lat]) => pr(lon, lat));

// De mémoire, en (longitude, latitude). Le Sénégal, Gambie comprise : le fleuve Sénégal de Saint-Louis à Bakel,
// la Falémé, la Guinée, la Guinée-Bissau, puis la côte, la presqu'île du Cap-Vert et la Grande Côte.
const SENEGAL = carte([
  [-16.52, 16.05], [-16.1, 16.5], [-15.5, 16.55], [-14.96, 16.65], [-14.35, 16.6], [-13.8, 16.15], [-13.25, 15.65], [-12.9, 15.25], [-12.45, 14.9], [-12.2, 14.75],
  [-12.0, 14.4], [-11.75, 13.9], [-11.6, 13.4], [-11.4, 12.9], [-11.37, 12.4], [-12.4, 12.4], [-13.1, 12.6], [-13.7, 12.67], [-15.2, 12.68], [-16.2, 12.45],
  [-16.72, 12.33], [-16.75, 12.6], [-16.78, 13.06], [-16.7, 13.3], [-16.58, 13.45], [-16.55, 13.5], [-16.7, 13.6], [-16.75, 13.9], [-16.85, 14.15], [-16.97, 14.4],
  [-17.15, 14.6], [-17.45, 14.67], [-17.53, 14.75], [-17.3, 14.8], [-17.1, 14.92], [-16.75, 15.3], [-16.55, 15.75],
]);
// La Gambie : une bande d'une vingtaine de kilomètres autour du fleuve, de la mer jusqu'à 300 km dans les terres.
const GAMBIE = carte([
  [-16.78, 13.08], [-16.2, 13.2], [-15.8, 13.28], [-15.3, 13.42], [-14.85, 13.42], [-14.5, 13.3], [-14.2, 13.18], [-13.85, 13.28], [-13.8, 13.4], [-13.85, 13.5],
  [-14.2, 13.47], [-14.6, 13.62], [-14.9, 13.78], [-15.3, 13.75], [-15.7, 13.7], [-16.1, 13.58], [-16.55, 13.58], [-16.55, 13.5], [-16.58, 13.45], [-16.7, 13.3],
]);
// Le fleuve Gambie, de la frontière guinéenne à la mer : Kédougou, la traversée de la Gambie, l'estuaire.
const FLEUVE = carte([
  [-12.15, 12.4], [-12.18, 12.55], [-12.35, 12.85], [-12.8, 12.9], [-13.3, 13.05], [-13.6, 13.25], [-13.8, 13.4], [-14.21, 13.32], [-14.5, 13.45], [-14.76, 13.55],
  [-14.9, 13.65], [-15.2, 13.6], [-15.6, 13.52], [-15.8, 13.42], [-16.2, 13.33], [-16.45, 13.4], [-16.62, 13.47],
]);
// Banjul, sur l'île Sainte-Marie, à l'embouchure.
const [BX, BY] = pr(-16.58, 13.45);
const X_MER = pr(-16.62, 13.47)[0], X_SOURCE = FLEUVE[0][0];
// Le fleuve s'élargit vers son estuaire.
const large = (x: number) => 0.9 + 2.2 * Math.max(0, Math.min(1, (pr(-15.3, 13)[0] - x) / (pr(-15.3, 13)[0] - X_MER)));

const auFleuve = (x: number, y: number) => FLEUVE.slice(1).reduce((m, b, k) => Math.min(m, distSeg(x, y, FLEUVE[k], b)), Infinity);

export const dessin: Dessin = (P) => {
  const sen = champ(SENEGAL), gam = champ(GAMBIE);
  // Le décor : l'Atlantique, le long de la côte.
  const COTE = SENEGAL.slice(20).concat([SENEGAL[0]]);
  P.semer((x, y) => !sen.dedans(x, y) && x < pr(-16.4, 14)[0] && y > pr(0, 16.2)[1] && y < pr(0, 12.25)[1], [16, 14, pr(-16.3, 14)[0], 226], {
    d: 2.6,
    r: 0.55,
    c: "bleu",
    proba: (x, y) => Math.exp(-COTE.slice(1).reduce((m, b, k) => Math.min(m, distSeg(x, y, COTE[k], b)), Infinity) / 9),
  });
  // Le Sénégal, tout autour.
  P.etape("souffle");
  P.trace(SENEGAL, { ferme: true, pas: 1.5, r: 0.8, c: "orange", t0: 0, t1: 0.3 });
  P.semer((x, y) => sen.dedans(x, y) && !gam.dedans(x, y), sen.boite, {
    d: 2,
    r: 0.65,
    c: "orange",
    proba: (x, y) => 0.16 + 0.84 * Math.exp(-sen.bord(x, y) / 3),
    t: (x) => (0.3 * (x - sen.boite[0])) / (sen.boite[2] - sen.boite[0]),
  });
  // Le fleuve Gambie coule vers la mer.
  P.etape("souffle");
  FLEUVE.slice(1).forEach((b, k) => {
    const a = FLEUVE[k];
    const w = large((a[0] + b[0]) / 2);
    P.semer((x, y) => distSeg(x, y, a, b) <= w, [Math.min(a[0], b[0]) - 4, Math.min(a[1], b[1]) - 4, Math.max(a[0], b[0]) + 4, Math.max(a[1], b[1]) + 4], {
      d: 1,
      r: 0.7,
      c: "bleu",
      t: (x) => (0.4 * (X_SOURCE - x)) / (X_SOURCE - X_MER),
    });
  });
  // Banjul, à l'embouchure.
  P.etape("goutte");
  P.bille(BX, BY, 3.2, "encre", 0);
  P.texte(BX - 14, BY + 20, "Banjul", { aligne: "right", police: "sans", gras: true, taille: 15, c: "encre" });
  // La Gambie : une bande de terre le long des deux rives.
  P.etape("carillon");
  P.semer((x, y) => gam.dedans(x, y) && Math.hypot(x - BX, y - BY) > 4.5 && auFleuve(x, y) > large(x) + 0.8, gam.boite, {
    d: 0.95,
    r: 0.72,
    c: "rose",
    proba: (x, y) => 0.6 + 0.4 * Math.exp(-gam.bord(x, y) / 1.2),
    t: (x) => (0.3 * (x - gam.boite[0])) / (gam.boite[2] - gam.boite[0]),
  });
  // Son nom au-dessus de la bande, relié à elle : posé seul dans le Sénégal, il le nommerait.
  const [GX, GY] = pr(-15.1, 14.25);
  P.ligne(GX, GY + 8, GX, pr(-15.1, 13.8)[1], { pas: 1.6, r: 0.75, c: "rose" });
  P.texte(GX, GY, "Gambie", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Le fleuve coule vers la mer : une onde le descend jusqu'à Banjul, qui palpite à son arrivée.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2) {
    const front = X_SOURCE + 30 - ((t * 60) % (X_SOURCE - X_MER + 60));
    const u = p.x - front;
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 150), 1];
  }
  if (p.e === 3) {
    const s = 0.12 * Math.max(0, Math.sin(t * 2.2));
    return [(p.x - BX) * s, (p.y - BY) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
