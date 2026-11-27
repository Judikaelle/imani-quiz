import type { Figure } from "./figure";

/**
 * Une figure, dessinée en SVG — repris de la maquette « Atelier des figures ».
 *
 * Pur et sans DOM : le même texte sert au rendu de React (components/figure/
 * figure.tsx), au peintre de la trappe qui pose cinquante boules sans passer
 * par React, et aux tests. Tout ce qui entre dans le texte vient du catalogue
 * (lib/figure/figure.ts) ou d'un identifiant que l'appelant fabrique : rien
 * qu'un joueur ait tapé.
 *
 * Le dessin se fait dans un carré centré sur le corps : le visage, la coiffe
 * et l'accessoire se posent à des hauteurs que chaque forme déclare. Trois
 * cadrages : la figure entière, coiffe comprise ; serré, qui grossit le corps
 * d'un cinquième dans les petites tailles (le choix de Pierre du 11 octobre
 * 2026) au prix du haut des coiffes ; le visage seul, pour les vignettes des
 * yeux et des bouches dans l'atelier.
 */

const E = "#2b0f52";
const n = (v: number) => Math.round(v * 100) / 100;

/* ---------- Couleurs ---------- */
const rvb = (h: string): [number, number, number] => {
  const x = parseInt(h.slice(1), 16);
  return [x >> 16, (x >> 8) & 255, x & 255];
};
const hex = (a: number[]) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const eclaircir = (h: string, f: number) => hex(rvb(h).map((v) => v + (255 - v) * f));
const assombrir = (h: string, f: number) => hex(rvb(h).map((v) => v * (1 - f)));
const ecart = (a: string, b: string) => {
  const A = rvb(a);
  const B = rvb(b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
};
const lum = (h: string) => {
  const [r, g, b] = rvb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
/** Un chapeau cyan sur un corps cyan disparaît : il prend alors sa seconde couleur. */
const contre = (voulu: string, corps: string, autre: string) => (ecart(voulu, corps) < 100 ? autre : voulu);
const etoile = (cx: number, cy: number, R: number, r: number) => {
  let d = "";
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r : R;
    d += (k ? "L" : "M") + n(cx + Math.cos(a) * rr) + "," + n(cy + Math.sin(a) * rr);
  }
  return d + "Z";
};

/* ---------- Les formes ---------- */
interface Forme {
  prims: string;
  /** [y de la ligne des yeux, échelle du visage] */
  visage: [number, number];
  /** [y où se pose la coiffe, échelle de la coiffe] */
  tete: [number, number];
  /** y de l'écharpe et du nœud. */
  cou: number;
  reflet: [number, number];
  bas: number;
  /** Où s'épingle le badge : le centre du drapeau, en bas à gauche du corps, à l'écart de la bouche. */
  badge: [number, number];
  /** Où pend une boucle d'oreille, sur le flanc droit — la gauche en miroir. */
  flanc: [number, number];
  arrondi?: number;
  papillotes?: boolean;
  rayures?: boolean;
}

const FORMES: Record<Figure["forme"], Forme> = {
  rond: { prims: '<circle cx="0" cy="0" r="38"/>', visage: [-6, 1], tete: [-31, 1], cou: 29, reflet: [-15, -20], bas: 38, badge: [-21, 22], flanc: [37, 2] },
  oeuf: {
    prims: '<path d="M0,-44C24,-44 36,-12 36,10C36,30 20,40 0,40C-20,40 -36,30 -36,10C-36,-12 -24,-44 0,-44Z"/>',
    visage: [-4, 0.95],
    tete: [-37, 0.86],
    cou: 30,
    reflet: [-14, -24],
    bas: 40,
    badge: [-19, 25],
    flanc: [35, 2],
  },
  goutte: {
    prims: '<path d="M0,-50C8,-36 36,-16 36,10C36,30 20,40 0,40C-20,40 -36,30 -36,10C-36,-16 -8,-36 0,-50Z"/>',
    visage: [2, 0.95],
    tete: [-33, 0.72],
    cou: 34,
    reflet: [-16, -6],
    bas: 40,
    badge: [-20, 26],
    flanc: [35, 8],
  },
  pave: {
    prims: '<path d="M-16,-36H16Q36,-36 36,-16V18Q36,38 16,38H-16Q-36,38 -36,18V-16Q-36,-36 -16,-36Z"/>',
    visage: [-6, 1],
    tete: [-32, 1],
    cou: 28,
    reflet: [-19, -22],
    bas: 38,
    badge: [-21, 24],
    flanc: [36, 0],
  },
  fantome: {
    prims:
      '<path d="M-34,-6C-34,-28 -18,-40 0,-40C18,-40 34,-28 34,-6V36Q28.3,44 22.7,36Q17,28 11.3,36Q5.7,44 0,36Q-5.7,28 -11.3,36Q-17,44 -22.7,36Q-28.3,28 -34,36Z"/>',
    visage: [-8, 0.95],
    tete: [-34, 0.95],
    cou: 23,
    reflet: [-17, -24],
    bas: 42,
    badge: [-20, 21],
    flanc: [34, -3],
  },
  nuage: {
    prims:
      '<circle cx="0" cy="-12" r="26"/><circle cx="-23" cy="4" r="18"/><circle cx="23" cy="4" r="18"/><rect x="-38" y="2" width="76" height="34" rx="17"/>',
    visage: [-2, 0.92],
    tete: [-33, 0.9],
    cou: 30,
    reflet: [-12, -25],
    bas: 36,
    badge: [-22, 23],
    flanc: [40, 5],
  },
  etoile: {
    prims: `<path d="${etoile(0, 0, 44, 26)}"/>`,
    arrondi: 9,
    visage: [-1, 0.8],
    tete: [-31, 0.68],
    cou: 24,
    reflet: [-11, -14],
    bas: 41,
    badge: [-17, 23],
    flanc: [33, 0],
  },
  bonbon: {
    prims: '<circle cx="0" cy="2" r="33"/>',
    papillotes: true,
    rayures: true,
    visage: [-3, 0.88],
    tete: [-26, 0.86],
    cou: 27,
    reflet: [-13, -16],
    bas: 35,
    badge: [-19, 22],
    flanc: [32, 10],
  },
};

/* ---------- Les yeux ---------- */
const irisDe = (c: string) => (lum(c) < 0.35 ? eclaircir(c, 0.35) : assombrir(c, 0.4));
const DEUX = [-13, 13];

const YEUX: Record<Figure["yeux"], { joues?: boolean; d: (c: string) => string }> = {
  ronds: {
    d: () =>
      DEUX.map(
        (x) =>
          `<ellipse cx="${x}" cy="0" rx="8.5" ry="10" fill="#fff" stroke="${E}" stroke-width="2.6"/><circle class="pupille" cx="${x + 1}" cy="2" r="4.8" fill="${E}"/><circle cx="${x - 0.6}" cy="0.2" r="1.7" fill="#fff"/>`,
      ).join(""),
  },
  points: {
    joues: true,
    d: () => [-11, 11].map((x) => `<ellipse cx="${x}" cy="1" rx="3.6" ry="4.6" fill="${E}"/><circle cx="${x - 1}" cy="-0.6" r="1.1" fill="#fff"/>`).join(""),
  },
  tarte: {
    // L'entaille en part de tarte des dessins animés des années trente.
    d: () =>
      [-12, 12]
        .map((x) => {
          const px = x + 0.6;
          const py = 2.6;
          const rx = 4.8;
          const ry = 7;
          const a1 = (-80 * Math.PI) / 180;
          const a2 = (-38 * Math.PI) / 180;
          return `<ellipse cx="${x}" cy="0" rx="7.4" ry="11" fill="#fff" stroke="${E}" stroke-width="2.6"/><ellipse cx="${px}" cy="${py}" rx="${rx}" ry="${ry}" fill="${E}"/><path d="M${px},${py}L${n(px + rx * Math.cos(a1))},${n(py + ry * Math.sin(a1))}A${rx},${ry} 0 0 1 ${n(px + rx * Math.cos(a2))},${n(py + ry * Math.sin(a2))}Z" fill="#fff"/>`;
        })
        .join(""),
  },
  manga: {
    d: (c) =>
      DEUX.map(
        (x, k) =>
          `<ellipse cx="${x}" cy="0" rx="9.5" ry="11.5" fill="#fff" stroke="${E}" stroke-width="1.6"/><ellipse cx="${x}" cy="1.6" rx="7" ry="8.8" fill="${irisDe(c)}"/><ellipse cx="${x}" cy="2.4" rx="3.6" ry="4.4" fill="${E}"/><circle cx="${x - 2.8}" cy="-2.6" r="2.7" fill="#fff"/><circle cx="${x + 2.8}" cy="5.6" r="1.2" fill="#fff"/><path d="M${x - 10.4},0.5A10.4,12.4 0 0 1 ${x + 10.4},0.5" fill="none" stroke="${E}" stroke-width="3.4" stroke-linecap="round"/><path d="M${x + (k ? 9.6 : -9.6)},-4.5l${k ? 3.4 : -3.4},-2.8" stroke="${E}" stroke-width="2.4" stroke-linecap="round"/>`,
      ).join(""),
  },
  chat: {
    d: () =>
      DEUX.map(
        (x, k) =>
          `<g transform="rotate(${k ? -10 : 10} ${x} 0)"><path d="M${x - 10},0Q${x},-16 ${x + 10},0Q${x},16 ${x - 10},0Z" fill="#cdec5c" stroke="${E}" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="${x}" cy="0" rx="1.9" ry="6.4" fill="${E}"/><circle cx="${x - 3}" cy="-2" r="1.2" fill="#fff"/></g>`,
      ).join(""),
  },
  cyclope: {
    d: (c) =>
      `<circle cx="0" cy="0" r="14" fill="#fff" stroke="${E}" stroke-width="2.8"/><circle cx="0.8" cy="1.6" r="8.4" fill="${irisDe(c)}"/><circle cx="0.8" cy="1.6" r="4.4" fill="${E}"/><circle cx="-2.4" cy="-1.8" r="2.4" fill="#fff"/>`,
  },
  paupieres: {
    d: (c) => {
      const peau = lum(c) < 0.35 ? eclaircir(c, 0.2) : assombrir(c, 0.2);
      return DEUX.map(
        (x) =>
          `<ellipse cx="${x}" cy="0" rx="8.5" ry="9.8" fill="#fff"/><circle cx="${x + 0.6}" cy="3.6" r="4.4" fill="${E}"/><path d="M${x - 8.5},0.6A8.5,9.8 0 0 1 ${x + 8.5},0.6Z" fill="${peau}"/><ellipse cx="${x}" cy="0" rx="8.5" ry="9.8" fill="none" stroke="${E}" stroke-width="2.6"/><path d="M${x - 8.5},0.6H${x + 8.5}" stroke="${E}" stroke-width="2.6" stroke-linecap="round"/>`,
      ).join("");
    },
  },
  etoiles: {
    d: () =>
      DEUX.map(
        (x) =>
          `<ellipse cx="${x}" cy="0" rx="8.5" ry="10" fill="#fff" stroke="${E}" stroke-width="2.6"/><path d="${etoile(x + 0.5, 1.4, 6, 2.6)}" fill="#ffc63d" stroke="${E}" stroke-width="1.3" stroke-linejoin="round"/>`,
      ).join(""),
  },
};

/* ---------- Les bouches ---------- */
const LANGUE = "#ff7a9c";
const trait = (d: string, w = 3) => `<path d="${d}" fill="none" stroke="${E}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const BOUCHES: Record<Figure["bouche"], () => string> = {
  sourire: () => trait("M-9,18Q0,27 9,18"),
  rire: () =>
    `<path d="M-10,16Q0,32 10,16Z" fill="${E}" stroke="${E}" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="0" cy="21.6" rx="4" ry="2.3" fill="${LANGUE}"/>`,
  lapin: () =>
    `<rect x="-4.2" y="19" width="4.2" height="5.8" rx="1.2" fill="#fff" stroke="${E}" stroke-width="1.5"/><rect x="0" y="19" width="4.2" height="5.8" rx="1.2" fill="#fff" stroke="${E}" stroke-width="1.5"/>` +
    trait("M-9,17Q0,24 9,17"),
  oh: () => `<ellipse cx="0" cy="21" rx="4.6" ry="5.6" fill="${E}"/><ellipse cx="0" cy="23.4" rx="2.4" ry="1.5" fill="${LANGUE}"/>`,
  chat: () => trait("M-9,18Q-4.5,24 0,18Q4.5,24 9,18", 2.8),
  langue: () => `<path d="M1.5,20.5Q1,29 5.5,29Q10,29 9.5,20" fill="${LANGUE}" stroke="${E}" stroke-width="2"/>` + trait("M-9,18Q0,24 10,18"),
  crocs: () =>
    `<path d="M-6.5,20.4L-4.6,26L-2.6,21.4Z" fill="#fff" stroke="${E}" stroke-width="1.3" stroke-linejoin="round"/><path d="M6.5,20.4L4.6,26L2.6,21.4Z" fill="#fff" stroke="${E}" stroke-width="1.3" stroke-linejoin="round"/>` +
    trait("M-11,18Q0,25 11,18"),
  moue: () => trait("M-9,21Q-4.5,17 0,21Q4.5,25 9,21"),
};

/* ---------- Les coiffes ---------- */
const COIFFES: Record<Figure["coiffe"], ((c: string) => string) | null> = {
  aucune: null,
  couronne: (c) => {
    const o = contre("#ffc63d", c, "#dfe6f2");
    const bout = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${o}" stroke="${E}" stroke-width="2"/>`;
    return `<path d="M-22,3L-25,-24L-12,-11L0,-29L12,-11L25,-24L22,3Z" fill="${o}" stroke="${E}" stroke-width="3" stroke-linejoin="round"/>${bout(-25, -25)}${bout(0, -30)}${bout(25, -25)}<circle cx="0" cy="-6" r="3.8" fill="#ff5fa8" stroke="${E}" stroke-width="1.8"/><circle cx="-12" cy="-3" r="2.4" fill="#1fb8de" stroke="${E}" stroke-width="1.4"/><circle cx="12" cy="-3" r="2.4" fill="#2ee6c8" stroke="${E}" stroke-width="1.4"/>`;
  },
  haut: () =>
    `<ellipse cx="0" cy="0" rx="31" ry="6.5" fill="#3a2a5c" stroke="${E}" stroke-width="3"/><path d="M-19,0L-17,-40Q0,-43 17,-40L19,0Q0,3 -19,0Z" fill="#3a2a5c" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M-18.6,-9L18.6,-9L18.9,-2Q0,1 -18.9,-2Z" fill="#ff5a63"/><path d="M-11,-35L-10.4,-15" stroke="#fff" stroke-opacity=".25" stroke-width="3.2" stroke-linecap="round"/>`,
  casquette: (c) => {
    const o = contre("#1fb8de", c, "#ff5fa8");
    const v = assombrir(o, 0.28);
    return `<path d="M-27,3C-27,-29 27,-29 27,3Z" fill="${o}" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M0,-20V1M-14,-15Q-9,-6 -9,1M14,-15Q9,-6 9,1" fill="none" stroke="${v}" stroke-width="1.8"/><path d="M8,-1Q34,-6 43,3Q30,9 8,4Z" fill="${v}" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><circle cx="0" cy="-21.5" r="3.2" fill="${o}" stroke="${E}" stroke-width="2"/>`;
  },
  bonnet: (c) => {
    const o = contre("#ff9a3d", c, "#a46bff");
    return `<path d="M-28,1C-28,-34 28,-34 28,1Z" fill="${o}" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M-13,-2L-11,-21M0,-2V-24M13,-2L11,-21" stroke="${assombrir(o, 0.2)}" stroke-width="2.2" stroke-linecap="round"/><rect x="-30" y="-7" width="60" height="11" rx="5.5" fill="${eclaircir(o, 0.35)}" stroke="${E}" stroke-width="3"/><circle cx="0" cy="-28" r="7.5" fill="#fff1d6" stroke="${E}" stroke-width="2.6"/>`;
  },
  beret: (c) => {
    const o = contre("#ff5a63", c, "#6d8bff");
    return `<g transform="rotate(-10)"><ellipse cx="3" cy="-6" rx="30" ry="10.5" fill="${o}" stroke="${E}" stroke-width="3"/><path d="M-22,-1Q3,6 28,-1" fill="none" stroke="${assombrir(o, 0.25)}" stroke-width="2"/><path d="M3,-16q1,-6 5,-7" fill="none" stroke="${E}" stroke-width="3" stroke-linecap="round"/></g>`;
  },
  cornes: () =>
    [-1, 1]
      .map(
        (s) =>
          `<path d="M${s * 19},-9Q${s * 41},-10 ${s * 41},-37Q${s * 31},-19 ${s * 15},-19Z" fill="#fff3d6" stroke="${E}" stroke-width="3" stroke-linejoin="round"/>`,
      )
      .join("") +
    `<path d="M-27,3C-27,-30 27,-30 27,3Z" fill="#a9b2c6" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M0,-21V-4" stroke="${E}" stroke-width="2"/><rect x="-28" y="-5" width="56" height="9" rx="3" fill="#8790a6" stroke="${E}" stroke-width="2.4"/>` +
    [-18, -6, 6, 18].map((x) => `<circle cx="${x}" cy="-0.5" r="1.7" fill="#e7ecf5"/>`).join(""),
  helice: (c) => {
    const o = contre("#ff5a63", c, "#6d8bff");
    return `<path d="M-27,2C-27,-30 27,-30 27,2Z" fill="${o}"/><path d="M-10,2C-10,-29 10,-29 10,2Z" fill="#ffc63d"/><path d="M-27,2C-27,-30 27,-30 27,2Z" fill="none" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><path d="M0,-22V-31" stroke="${E}" stroke-width="3" stroke-linecap="round"/><g class="figure-pales"><ellipse cx="-11" cy="-32" rx="11" ry="3.4" fill="#1fb8de" stroke="${E}" stroke-width="2"/><ellipse cx="11" cy="-32" rx="11" ry="3.4" fill="#9be15d" stroke="${E}" stroke-width="2"/></g><circle cx="0" cy="-32" r="3" fill="#ffc63d" stroke="${E}" stroke-width="2"/>`;
  },
};

/* ---------- Les accessoires ---------- */
const VERRE = `fill="#fff" fill-opacity=".14" stroke="${E}" stroke-width="3"`;
interface Accessoire {
  visage?: (c: string, xs: number[]) => string;
  corps?: (c: string, f: Forme) => string;
  /** Ce qui se porte au corps, abîmé — sans, il penche autour du cou. */
  corpsAbime?: (c: string, f: Forme) => string;
  bande?: (c: string, f: Forme, id: string) => string;
}

/** Ce qui est sur la peau et non un objet porté : rien à abîmer. */
const SUR_LA_PEAU: ReadonlySet<Figure["accessoire"]> = new Set(["rousseur", "paillettes", "maquillage"]);

/** Une boucle d'oreille, pendue au flanc `s` (-1 à gauche, 1 à droite) : le clou, l'anneau, une perle. */
function boucle(c: string, f: Forme, s: number, avecAnneau = true): string {
  const o = contre("#ffc63d", c, "#dfe6f2");
  const x = s * f.flanc[0];
  const y = f.flanc[1];
  const anneau = avecAnneau
    ? `<circle cx="${x}" cy="${y + 8}" r="5.4" fill="none" stroke="${E}" stroke-width="5"/><circle cx="${x}" cy="${y + 8}" r="5.4" fill="none" stroke="${o}" stroke-width="2.4"/><circle cx="${x}" cy="${y + 13.6}" r="2.4" fill="#ff5fa8" stroke="${E}" stroke-width="1.5"/>`
    : "";
  return `${anneau}<circle cx="${x}" cy="${y}" r="2.8" fill="${o}" stroke="${E}" stroke-width="1.8"/>`;
}

/** Une paillette à quatre branches. */
const scintille = (x: number, y: number, r: number, couleur: string) =>
  `<path d="M${x},${y - r}Q${x},${y} ${x + r},${y}Q${x},${y} ${x},${y + r}Q${x},${y} ${x - r},${y}Q${x},${y} ${x},${y - r}Z" fill="${couleur}" stroke="${E}" stroke-width="1.1" stroke-linejoin="round"/>`;

const ACCESSOIRES: Record<Figure["accessoire"], Accessoire> = {
  aucun: {},
  lunettes: {
    visage: (c, xs) =>
      xs.length === 1
        ? `<circle cx="0" cy="0" r="18" ${VERRE}/><path d="M-11,-9L-6,-13" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>` +
          trait("M-18,-3L-30,-7M18,-3L30,-7", 2.8)
        : xs
            .map(
              (x) =>
                `<circle cx="${x}" cy="0" r="11" ${VERRE}/><path d="M${x - 6},-5L${x - 2.5},-8" stroke="#fff" stroke-opacity=".7" stroke-width="1.8" stroke-linecap="round"/>`,
            )
            .join("") + trait("M-2.6,-1.6Q0,-4.2 2.6,-1.6M-24,-2L-31,-5M24,-2L31,-5", 2.8),
  },
  soleil: {
    visage: (c, xs) =>
      xs.length === 1
        ? `<path d="M-23,-9H23Q23,11 0,12Q-23,11 -23,-9Z" fill="#1d1233" stroke="${E}" stroke-width="2.8" stroke-linejoin="round"/><path d="M-14,-4H-5" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>` +
          trait("M-23,-7L-31,-10M23,-7L31,-10", 2.8)
        : xs
            .map(
              (x) =>
                `<path d="M${x - 11},-7H${x + 11}Q${x + 11},9 ${x},9.5Q${x - 11},9 ${x - 11},-7Z" fill="#1d1233" stroke="${E}" stroke-width="2.6" stroke-linejoin="round"/><path d="M${x - 6},-3H${x - 1.5}" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>`,
            )
            .join("") + trait("M-25,-7.5H25M-24,-6L-31,-9M24,-6L31,-9"),
  },
  monocle: {
    visage: (c, xs) => {
      const un = xs.length === 1;
      const x = un ? 0 : 13;
      const r = un ? 17.5 : 11;
      return `<circle cx="${x}" cy="0" r="${r}" fill="#fff" fill-opacity=".16" stroke="${E}" stroke-width="4.6"/><circle cx="${x}" cy="0" r="${r}" fill="none" stroke="#ffc63d" stroke-width="2.2"/><path d="M${n(x + r * 0.7)},${n(r * 0.7)}Q${x + r + 6},${r + 10} ${x + r - 2},${r + 22}" fill="none" stroke="#ffc63d" stroke-width="1.5" stroke-dasharray="2.2 1.6"/>`;
    },
  },
  moustache: {
    visage: () =>
      [-1, 1]
        .map(
          (s) =>
            `<path d="M0,15.5C${s * 4},10 ${s * 12},10.5 ${s * 16},7.5C${s * 17},14.5 ${s * 9},19.5 0,17.2Z" fill="#3a2410" stroke="${E}" stroke-width="1.2" stroke-linejoin="round"/>`,
        )
        .join(""),
  },
  noeud: {
    corps: (c, f) => {
      const o = contre("#ff5fa8", c, "#1fb8de");
      return `<g transform="translate(0 ${f.cou}) scale(${f.visage[1]})"><path d="M0,0L-14,-8.5Q-16.5,0 -14,8.5ZM0,0L14,-8.5Q16.5,0 14,8.5Z" fill="${o}" stroke="${E}" stroke-width="2.4" stroke-linejoin="round"/><rect x="-3.8" y="-4.4" width="7.6" height="8.8" rx="2.6" fill="${assombrir(o, 0.2)}" stroke="${E}" stroke-width="2"/></g>`;
    },
  },
  echarpe: {
    bande: (c, f, id) => {
      const o = contre("#ff5a63", c, "#1fb8de");
      const y = f.cou;
      return `<g clip-path="url(#${id}k)"><rect x="-60" y="${y - 7}" width="120" height="12" fill="${o}"/><rect x="-60" y="${y - 2.6}" width="120" height="2.6" fill="${eclaircir(o, 0.55)}"/><path d="M-60,${y - 7}H60M-60,${y + 5}H60" stroke="${E}" stroke-width="2.6"/></g>`;
    },
    corps: (c, f) => {
      const o = contre("#ff5a63", c, "#1fb8de");
      const y = f.cou;
      return `<path d="M7,${y + 1}L17,${y + 1}L19.5,${y + 15}L9.5,${y + 15}Z" fill="${o}" stroke="${E}" stroke-width="2.4" stroke-linejoin="round"/><path d="M11.5,${y + 15}v3M14.5,${y + 15}v3M17.5,${y + 15}v3" stroke="${o}" stroke-width="1.8" stroke-linecap="round"/>`;
    },
  },
  rousseur: {
    visage: (c) => {
      const t = lum(c) < 0.35 ? eclaircir(c, 0.5) : assombrir(c, 0.4);
      const points: [number, number, number][] = [
        [19, 8, 1.5],
        [23, 10.5, 1.3],
        [17.5, 12, 1.2],
        [21.5, 14, 1.1],
      ];
      return [-1, 1].map((s) => points.map(([x, y, r]) => `<circle cx="${s * x}" cy="${y}" r="${r}" fill="${t}"/>`).join("")).join("");
    },
  },
  boucles: {
    corps: (c, f) => boucle(c, f, -1) + boucle(c, f, 1),
    // Abîmées, l'une a perdu son anneau : il n'en reste que le clou.
    corpsAbime: (c, f) => boucle(c, f, -1) + boucle(c, f, 1, false),
  },
  paillettes: {
    visage: (c) => {
      const dore = contre("#ffc63d", c, "#fff1d6");
      const rose = contre("#ff9be0", c, "#8ff0ff");
      return (
        scintille(-24, -12, 5, dore) +
        scintille(25, -9, 4, rose) +
        scintille(-21, 11, 3.4, rose) +
        scintille(23, 13, 3.8, dore) +
        scintille(0, -19, 2.8, "#ffffff") +
        [
          [-28, 2],
          [29, 4],
          [-15, 17],
          [16, -18],
        ]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${dore}" stroke="${E}" stroke-width=".7"/>`)
          .join("")
      );
    },
  },
  maquillage: {
    // Un fard sur les paupières, un trait d'eye-liner relevé au coin, du rose aux joues.
    visage: (c, xs) => {
      const fard = contre("#a46bff", c, "#2ee6c8");
      const rose = contre("#ff5fa8", c, assombrir(c, 0.25));
      const k = xs.length === 1 ? 1.5 : 1;
      const paupieres = xs
        .map(
          (x) =>
            `<path d="M${n(x - 10 * k)},${n(-5 * k)}Q${x},${n(-19 * k)} ${n(x + 10 * k)},${n(-5 * k)}Q${x},${n(-12 * k)} ${n(x - 10 * k)},${n(-5 * k)}Z" fill="${fard}" fill-opacity=".9"/>`,
        )
        .join("");
      const traits = (xs.length === 1 ? [-1, 1].map((s) => [0, s] as const) : xs.map((x) => [x, Math.sign(x)] as const))
        .map(([x, s]) => trait(`M${n(x + s * 9 * k)},${n(-3 * k)}L${n(x + s * 14 * k)},${n(-8 * k)}`, 2.4))
        .join("");
      const joues = [-1, 1].map((s) => `<ellipse cx="${s * 22}" cy="11" rx="5.6" ry="3.2" fill="${rose}" fill-opacity=".6"/>`).join("");
      return paupieres + traits + joues;
    },
  },
};

/* ---------- Le badge ---------- */
/*
 * Un drapeau des fiertés, épinglé comme un autocollant en bas à gauche du
 * corps (27 novembre 2026). Dessiné ici et non en emoji : la police du jeu ne
 * connaît aucun drapeau. Les couleurs sont celles des drapeaux, en données —
 * lib/figure/figure.test.ts en vérifie l'ordre, et que le dessin les suit.
 *
 * LISIBLE EN PETIT : au salon, une figure fait quelques dizaines de pixels.
 * Le drapeau y garde ses bandes pleines, sans dégradé ni reflet, dans un liseré
 * blanc cerné d'encre qui le détache de n'importe quelle couleur de corps — le
 * même contour que tout le reste de la figure.
 */
export interface Drapeau {
  /** Les bandes, de haut en bas, toutes de même hauteur : un drapeau en 2-1-2 répète ses couleurs. */
  bandes: readonly string[];
  /** Un anneau au centre — celui du drapeau intersexe. */
  anneau?: string;
}

export const DRAPEAUX: Record<Exclude<Figure["badge"], "aucun">, Drapeau> = {
  // Six bandes, la version de 1979.
  arcenciel: { bandes: ["#e40303", "#ff8c00", "#ffed00", "#008026", "#004dff", "#750787"] },
  trans: { bandes: ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"] },
  // Magenta deux cinquièmes, lavande un cinquième, bleu roi deux cinquièmes.
  bi: { bandes: ["#d60270", "#d60270", "#9b4f96", "#0038a8", "#0038a8"] },
  pan: { bandes: ["#ff218c", "#ffd800", "#21b1ff"] },
  // La version à cinq bandes, de l'orange foncé au rose foncé.
  lesbien: { bandes: ["#d52d00", "#ff9a56", "#ffffff", "#d362a4", "#a30262"] },
  nonbinaire: { bandes: ["#fcf434", "#ffffff", "#9c59d1", "#2c2c2c"] },
  ace: { bandes: ["#000000", "#a3a3a3", "#ffffff", "#800080"] },
  intersexe: { bandes: ["#ffd800"], anneau: "#7902aa" },
};

/** Le drapeau : 24 sur 16 dans un liseré blanc de 2,5 — lisible en petit sans manger la figure. */
const DRAPEAU_L = 24;
const DRAPEAU_H = 16;

function badge(d: Drapeau, [x, y]: [number, number], id: string): string {
  const l = DRAPEAU_L;
  const h = DRAPEAU_H;
  const hb = h / d.bandes.length;
  // Chaque bande déborde un peu sur la suivante : pas de filet clair entre deux bandes à l'antialiasing.
  const bandes = d.bandes
    .map((couleur, i) => `<rect class="figure-bande" x="${-l / 2}" y="${n(-h / 2 + i * hb)}" width="${l}" height="${n(hb + 0.4)}" fill="${couleur}"/>`)
    .join("");
  const anneau = d.anneau ? `<circle class="figure-anneau" cx="0" cy="0" r="${n(h * 0.24)}" fill="none" stroke="${d.anneau}" stroke-width="${n(h * 0.11)}"/>` : "";
  return (
    `<g class="figure-badge" transform="translate(${x} ${y}) rotate(-8)">` +
    `<rect x="${-l / 2 - 2.5}" y="${-h / 2 - 2.5}" width="${l + 5}" height="${h + 5}" rx="4.5" fill="#ffffff" stroke="${E}" stroke-width="2.6"/>` +
    `<clipPath id="${id}d"><rect x="${-l / 2}" y="${-h / 2}" width="${l}" height="${h}" rx="2.2"/></clipPath>` +
    `<g clip-path="url(#${id}d)">${bandes}${anneau}</g>` +
    `</g>`
  );
}

const papillotes = (c: string) =>
  [-1, 1]
    .map(
      (s) =>
        `<path d="M${s * 26},2L${s * 52},-17Q${s * 45},2 ${s * 52},21Z" fill="${eclaircir(c, 0.45)}" stroke="${E}" stroke-width="3.5" stroke-linejoin="round"/><path d="M${s * 30},2L${s * 46},-9M${s * 30},2L${s * 46},13" stroke="${E}" stroke-width="1.6" stroke-opacity=".45" stroke-linecap="round"/>`,
    )
    .join("");
const rayures = (c: string, id: string) =>
  `<g clip-path="url(#${id}k)" stroke="${lum(c) > 0.78 ? assombrir(c, 0.14) : "#ffffff"}" stroke-opacity=".3" stroke-width="7"><path d="M-44,-20L-14,40M-22,-34L14,40M2,-40L38,36M24,-40L50,20"/></g>`;
const joues = (c: string) => {
  const b = contre("#ff5fa8", c, assombrir(c, 0.25));
  return [-1, 1].map((s) => `<ellipse cx="${s * 21}" cy="10" rx="5.4" ry="3.1" fill="${b}" fill-opacity=".55"/>`).join("");
};

/* ---------- La figure abîmée ---------- */
/*
 * Celle d'une personne éliminée en royale (Pierre, 14 octobre 2026) : SES
 * ACCESSOIRES SEULEMENT, jamais elle — ni cicatrice, ni pansement. La coiffe
 * part de travers et se fêle ; les verres glissent et l'un se fend ; ce qui se
 * porte au cou penche. Le corps et le visage restent ceux qu'on a composés :
 * c'est encore sa figure, seulement la partie est finie pour elle.
 */

/** La fêlure d'une coiffe, dans ses coordonnées : sous le haut du béret, la plus basse des coiffes. */
const FELURE = `<path class="figure-felure" d="M-7,-15L-2,-10L-6,-6L0,-1" fill="none" stroke="${E}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;

/** La fêlure d'un verre — lunettes, solaires, monocle — sur le dernier verre, en blanc comme une fente dans le verre. */
function felureDeVerre(accessoire: Figure["accessoire"], xs: number[]): string {
  if (accessoire !== "lunettes" && accessoire !== "soleil" && accessoire !== "monocle") return "";
  const x = accessoire === "monocle" ? (xs.length === 1 ? 0 : 13) : xs[xs.length - 1];
  return `<path class="figure-felure" d="M${x - 6},-6L${x - 1},-1L${x - 4},3L${x + 3},8" fill="none" stroke="#ffffff" stroke-opacity=".9" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/* ---------- La figure entière ---------- */
/** `badge` : le drapeau et ce qui l'entoure, pour les vignettes des badges dans l'atelier. */
export type Cadrage = "entier" | "serre" | "visage" | "badge";

export interface OptionsDeDessin {
  /** Un identifiant unique dans la page : il nomme le dégradé et le découpage. Lettres et chiffres seulement. */
  id: string;
  cadrage?: Cadrage;
  /** Clignement, flottement, hélice : l'aperçu de l'atelier. */
  vivant?: boolean;
  /** L'ombre portée au sol. */
  ombre?: boolean;
  /** Ce que dit un lecteur d'écran ; sans, la figure est décorative. */
  label?: string;
  /** Les accessoires abîmés — une personne éliminée en royale. Voir « La figure abîmée ». */
  abimee?: boolean;
}

const VB: Record<"entier" | "serre", string> = { entier: "-64 -78 128 128", serre: "-52 -60 104 104" };

/** Échappe un texte pour un attribut : le libellé est le seul texte qui n'est pas un identifiant du catalogue. */
const attribut = (texte: string) => texte.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** La figure en SVG. Le visage porte deux groupes, `regard` et `yeux` : la trappe déplace l'un, l'atelier fait cligner l'autre. */
export function svgDeFigure(figure: Figure, o: OptionsDeDessin): string {
  const f = FORMES[figure.forme] ?? FORMES.rond;
  const c = `#${figure.couleur}`;
  const id = o.id.replace(/[^A-Za-z0-9_-]/g, "");
  const ar = f.arrondi ?? 0;
  const [fy, fs] = f.visage;
  const [ty, ts] = f.tete;
  const yeux = YEUX[figure.yeux] ?? YEUX.ronds;
  const xs = figure.yeux === "cyclope" ? [0] : DEUX;
  const acc = ACCESSOIRES[figure.accessoire] ?? ACCESSOIRES.aucun;
  const coiffe = COIFFES[figure.coiffe] ?? null;
  const vb =
    o.cadrage === "visage"
      ? `-36 ${fy - 27} 72 72`
      : o.cadrage === "badge"
        ? `${f.badge[0] - 24} ${f.badge[1] - 26} 48 48`
        : VB[o.cadrage ?? "entier"];
  const role = o.label ? `role="img" aria-label="${attribut(o.label)}"` : 'aria-hidden="true"';
  let s = `<svg viewBox="${vb}" class="figure-svg${o.vivant ? " figure-svg--vivante" : ""}" ${role} focusable="false">`;
  s += `<defs><radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="${f.reflet[0] + 4}" cy="${f.reflet[1] + 6}" r="74"><stop offset="0" stop-color="${eclaircir(c, 0.55)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${assombrir(c, 0.3)}"/></radialGradient><clipPath id="${id}k">${f.prims}</clipPath></defs>`;
  if (o.ombre) s += `<ellipse class="figure-sol" cx="0" cy="${f.bas + 5}" rx="30" ry="4.5" fill="${E}" fill-opacity=".35"/>`;
  s += `<g class="figure-bouge">`;
  if (f.papillotes) s += papillotes(c);
  // Le contour d'encre : la même forme, épaissie et peinte dessous. Elle fait l'union des bosses du nuage.
  s += `<g fill="${E}" stroke="${E}" stroke-width="${ar + 7}" stroke-linejoin="round">${f.prims}</g>`;
  s += `<g fill="url(#${id}g)"${ar ? ` stroke="url(#${id}g)" stroke-width="${ar}" stroke-linejoin="round"` : ""}>${f.prims}</g>`;
  if (f.rayures) s += rayures(c, id);
  s += `<ellipse cx="${f.reflet[0]}" cy="${f.reflet[1]}" rx="9" ry="5.2" transform="rotate(-32 ${f.reflet[0]} ${f.reflet[1]})" fill="#fff" fill-opacity=".5"/>`;
  if (acc.bande) s += acc.bande(c, f, id);
  s += `<g transform="translate(0 ${fy}) scale(${fs})">`;
  if (yeux.joues) s += joues(c);
  s += `<g class="figure-regard"><g class="figure-yeux">${yeux.d(c)}</g></g>`;
  // Les yeux en croix de la figure sonnée (sa dernière vie perdue en royale) : cachés tant qu'on ne les demande pas.
  s += `<g class="figure-ko">${xs.map((x) => `<path class="figure-ko-croix" d="M${x - 6},-6L${x + 6},6M${x + 6},-6L${x - 6},6" stroke="${E}" stroke-width="4" stroke-linecap="round"/>`).join("")}</g>`;
  s += BOUCHES[figure.bouche]?.() ?? BOUCHES.sourire();
  if (acc.visage) {
    // Abîmé, l'accessoire du visage glisse et penche — et un verre se fend.
    // Pas les taches de rousseur, les paillettes ni le maquillage : ils sont
    // sur la peau, pas un objet porté.
    s += o.abimee && !SUR_LA_PEAU.has(figure.accessoire)
      ? `<g class="figure-abimee-accessoire" transform="translate(2.5 4) rotate(13)">${acc.visage(c, xs)}${felureDeVerre(figure.accessoire, xs)}</g>`
      : acc.visage(c, xs);
  }
  s += `</g>`;
  if (acc.corps) {
    // Ce qui se porte au cou penche, autour du cou ; ce qui a sa façon à lui de s'abîmer la suit.
    if (!o.abimee) s += acc.corps(c, f);
    else if (acc.corpsAbime) s += `<g class="figure-abimee-accessoire">${acc.corpsAbime(c, f)}</g>`;
    else s += `<g class="figure-abimee-accessoire" transform="rotate(28 0 ${f.cou})">${acc.corps(c, f)}</g>`;
  }
  // Le badge ne s'abîme pas avec la figure : on ne fêle pas un drapeau.
  if (figure.badge !== "aucun" && DRAPEAUX[figure.badge]) s += badge(DRAPEAUX[figure.badge], f.badge, id);
  if (coiffe) {
    // La coiffe part de travers, glisse sur le côté, et se fêle.
    s += o.abimee
      ? `<g class="figure-abimee-coiffe" transform="translate(-8 ${ty + 6}) scale(${ts}) rotate(-24)">${coiffe(c)}${FELURE}</g>`
      : `<g transform="translate(0 ${ty}) scale(${ts})">${coiffe(c)}</g>`;
  }
  return s + `</g></svg>`;
}
