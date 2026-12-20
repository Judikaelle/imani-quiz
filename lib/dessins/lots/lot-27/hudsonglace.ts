/* 02c64c44-c6c6-4db3-b95b-16a969664011 — Quelle vaste étendue d'eau salée du nord du Canada, parfois classée comme mer intérieure plutôt que simple baie, couvre plus de 800 000 km² et gèle presque entièrement chaque hiver ? → La baie d'Hudson. La baie, entre le Nunavut, le Manitoba, l'Ontario et le Québec ; à côté, la roue des douze mois se couvre de glace d'octobre à juin, un mois par tic, puis la baie gèle d'un bloc. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "hudsonglace";

// Projection simple : x suit la longitude × cos 58,5°, y suit −latitude ; de 66,5° N à 50,5° N.
type LL = readonly (readonly [number, number])[];
const K = 13.5, COS = Math.cos((58.5 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [14 + (lon + 96) * COS * K, 12 + (66.5 - lat) * K];
const geo = (pts: LL) => pts.map(pr);

// Les côtes, de mémoire (latitude, longitude), par des lieux sûrs : Naujaat, Chesterfield Inlet, Arviat, Churchill,
// l'embouchure du Nelson, Fort Severn, le cap Henrietta Maria, Moosonee au fond de la baie James, Chisasibi,
// Kuujjuarapik, Inukjuak, Puvirnituq, Ivujivik. Le continent est refermé hors du cadre.
const CONTINENT = geo([
  [67.5, -98], [67.5, -86.5], [66.5, -86.2], [65.9, -87.3], [65.2, -87.4], [64.6, -88.0], [64.0, -88.8], [63.3, -90.7], [62.8, -92.1],
  [62.2, -92.6], [61.1, -94.05], [59.9, -94.8], [58.77, -94.17], [58.8, -93.2], [57.9, -92.8], [57.1, -92.5], [57.25, -91.0], [56.8, -89.5],
  [56.0, -87.6], [55.6, -85.0], [55.15, -82.3], [54.0, -82.2], [52.9, -82.4], [52.2, -81.7], [51.3, -80.6], [51.5, -78.75], [52.25, -78.5],
  [53.8, -79.0], [54.6, -79.75], [55.28, -77.75], [56.55, -76.55], [57.5, -77.0], [58.45, -78.1], [59.3, -77.6], [60.03, -77.3], [60.8, -78.2],
  [61.6, -77.9], [62.4, -77.9], [62.2, -75.6], [61.9, -72], [61.5, -60], [49, -60], [49, -98],
]);
const SOUTHAMPTON = geo([
  [65.9, -84.6], [65.5, -86.6], [64.6, -87.3], [63.9, -86.4], [63.5, -85.6], [63.6, -84.5], [63.75, -83.0], [64.0, -81.0], [64.4, -80.9],
  [64.8, -82.0], [65.3, -83.0], [65.8, -83.6],
]);
const COATS = geo([[62.6, -83.6], [62.95, -83.2], [63.15, -82.2], [62.9, -81.9], [62.55, -82.6]]);
const MANSEL = geo([[62.1, -80.7], [62.4, -79.9], [62.0, -79.6], [61.75, -80.3]]);
const BAFFIN = geo([[67.5, -60], [67.5, -76], [65.7, -76.5], [65.0, -77.4], [64.6, -78.0], [64.25, -77.0], [64.2, -76.0], [63.8, -74.0], [63.6, -72], [63.0, -60]]);
// La baie : l'eau au sud d'une ligne qui ferme le détroit de Roes Welcome, longe Southampton et rejoint Ivujivik.
const BAIE = geo([[64.0, -98], [64.0, -80.8], [62.45, -77.7], [49, -74], [49, -98]]);

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (les dernières recouvrent les premières),
// et sa distance au plus proche changement de zone (chanfrein, deux passes).
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly (readonly [number, number])[])[], valeurs: number[]) {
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
        for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) zone[j * W + i] = valeurs[z];
    }
  });
  // La distance à la côte : seule la frontière terre / eau compte, pas la ligne qui ferme la baie.
  const terre = (n: number) => zone[n] === 2;
  const bord = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const n = j * W + i, z = terre(n);
      if ((i > 0 && terre(n - 1) !== z) || (i < W - 1 && terre(n + 1) !== z) || (j > 0 && terre(n - W) !== z) || (j < H - 1 && terre(n + W) !== z)) bord[n] = 0.5;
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
// 0 la mer hors de la baie, 1 la baie, 2 la terre.
const CARTE = aLaDemande(() => raster([BAIE, CONTINENT, SOUTHAMPTON, COATS, MANSEL, BAFFIN], [1, 2, 2, 2, 2, 2]));
const X_CARTE = pr([0, -72])[0];
const dansLaCarte = (x: number, y: number) => x > 4 && x < X_CARTE && y > 4 && y < 236;
// La carte s'efface vers la roue des mois.
const fondu = (x: number) => Math.max(0, Math.min(1, (X_CARTE - x) / 26));

// La roue des mois : janvier en haut, dans le sens des aiguilles d'une montre.
const CX = 284, CY = 120, R0 = 34, R1 = 50, RL = 62;
const MOIS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const angle = (m: number) => -Math.PI / 2 + (m * 2 * Math.PI) / 12;
// La glace d'octobre à juin : neuf mois, dans l'ordre où elle les tient.
const GLACE = [9, 10, 11, 0, 1, 2, 3, 4, 5];
const ETIQUETTE = pr([59.3, -86.3]);

export const dessin: Dessin = (P) => {
  // Le décor : la terre, et l'eau libre de la baie.
  P.semer((x, y) => dansLaCarte(x, y) && CARTE().zone(x, y) === 2, [4, 4, X_CARTE, 236], {
    d: 1.9,
    r: (x, y) => (CARTE().bord(x, y) < 1.6 ? 0.75 : 0.55),
    c: (x, y) => (CARTE().bord(x, y) < 1.6 ? "gris" : "pale"),
    proba: (x, y) => (0.12 + 0.88 * Math.exp(-CARTE().bord(x, y) / 1.5)) * fondu(x),
  });
  P.semer((x, y) => dansLaCarte(x, y) && CARTE().zone(x, y) === 1, [4, 4, X_CARTE, 236], { d: 5, r: 0.6, c: "bleu", proba: (x) => 0.55 * fondu(x) });
  // La roue : l'anneau des douze mois, en pâle, et leurs initiales.
  for (let m = 0; m < 12; m++) {
    const a = angle(m + 0.5);
    P.texte(CX + RL * Math.cos(a), CY + RL * Math.sin(a), MOIS[m], { police: "sans", gras: true, taille: 11, c: "gris" });
    const b = angle(m);
    P.ligne(CX + R0 * Math.cos(b), CY + R0 * Math.sin(b), CX + R1 * Math.cos(b), CY + R1 * Math.sin(b), { pas: 2.4, r: 0.5, c: "pale" });
  }
  P.cercle(CX, CY, R0, { pas: 2.6, r: 0.5, c: "pale" });
  P.cercle(CX, CY, R1, { pas: 2.6, r: 0.5, c: "pale" });
  // D'octobre à juin, un mois de glace par tic : elle se forme en octobre, se referme en novembre.
  GLACE.forEach((m, k) => {
    const prise = [0.35, 0.7][k] ?? 1;
    P.etape("tic");
    const a0 = angle(m) + 0.03, a1 = angle(m + 1) - 0.03;
    P.semer(
      (x, y) => {
        const r = Math.hypot(x - CX, y - CY);
        let a = Math.atan2(y - CY, x - CX);
        while (a < a0) a += 2 * Math.PI;
        return r > R0 + 1 && r < R1 - 1 && a < a1;
      },
      [CX - R1, CY - R1, CX + R1, CY + R1],
      { d: 1.5, r: 0.7, c: "bleu", t0: 0, t1: 0.15, proba: () => prise },
    );
  });
  // Et la baie gèle presque entièrement : la banquise, fendue de quelques chenaux.
  P.etape("carillon");
  const FENTES = Array.from({ length: 7 }, () => {
    const [x, y] = [20 + P.rng() * 120, 40 + P.rng() * 150];
    const a = P.rng() * Math.PI;
    const L = 14 + P.rng() * 24;
    return [x - L * Math.cos(a), y - L * Math.sin(a), x + L * Math.cos(a), y + L * Math.sin(a)];
  });
  const fente = (x: number, y: number) =>
    FENTES.some(([x0, y0, x1, y1]) => {
      const dx = x1 - x0, dy = y1 - y0;
      const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - x0 - u * dx, y - y0 - u * dy) < 1.1;
    });
  const [ex, ey] = ETIQUETTE;
  P.semer(
    (x, y) => dansLaCarte(x, y) && CARTE().zone(x, y) === 1 && !(Math.abs(x - ex) < 48 && Math.abs(y - ey) < 9),
    [4, 4, X_CARTE, 236],
    {
      d: 1.35,
      r: (x, y) => (CARTE().bord(x, y) < 3 ? 0.7 : 0.6),
      c: "bleu",
      proba: (x, y) => (fente(x, y) ? 0 : 0.55 + 0.45 * Math.exp(-CARTE().bord(x, y) / 4)),
      t: (x, y) => 0.25 * Math.min(1, CARTE().bord(x, y) / 40),
    },
  );
  P.texte(ex, ey, "baie d'Hudson", { police: "sans", gras: true, taille: 13, c: "rose" });
};

// Une lueur fait le tour des mois de glace ; la banquise ne bouge pas.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu" || p.e === 0 || p.x < X_CARTE) return [0, 0, 1, 1];
  const a = Math.atan2(p.y - CY, p.x - CX) / (2 * Math.PI) + 0.5;
  let u = (a - t * 0.2) % 1;
  if (u < 0) u += 1;
  return [0, 0, 1 + 0.6 * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.004), 1];
};
