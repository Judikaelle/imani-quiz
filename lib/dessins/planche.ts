/**
 * La planche : le moteur des dessins au pointillé de Tony, hors écran.
 *
 * Porté de la maquette « Le mot de la fin dessiné » (21 octobre 2026), à
 * l'identique : un dessin pose des points, chacun avec son étape et son
 * retard, puis `minuter` dit quand chacun apparaît. Rien ici ne touche au
 * DOM ni au son — le rendu est dans lib/dessins/rendu.ts, le son dans
 * lib/dessins/sons.ts —, et tout se rejoue à l'identique d'une graine : deux
 * écrans qui montrent la même question montrent le même dessin.
 *
 * LES ÉTAPES SONT LES ÉLÉMENTS IMPORTANTS (Tony, 21 octobre 2026). Ce qui est
 * posé avant le premier `P.etape()` est le décor, semé d'un coup ; chaque
 * `P.etape(son)` ouvre ensuite un élément, révélé l'un après l'autre avec son
 * son. Un seul message par dessin, une ou deux étiquettes au plus.
 *
 * Les dessins se tracent en unités de `LARGEUR` × `HAUTEUR` ; la toile les
 * met à l'échelle.
 */

export const LARGEUR = 360;
export const HAUTEUR = 240;
/** Le temps qu'un point met à éclore, en secondes. */
export const ECLOSION = 0.3;

export type Couleur = "encre" | "rose" | "bleu" | "jaune" | "vert" | "gris" | "pale" | "orange" | "rouge" | "indigo" | "violet";
export type Police = "mono" | "sans" | "titre";
export type Son = "goutte" | "tic" | "carillon" | "souffle" | "tonnerre" | "faux";
export type Pt = readonly [number, number];

export interface PointDuDessin {
  x: number;
  y: number;
  r: number;
  c: Couleur;
  /** Son étape : 0 est le décor. */
  e: number;
  /** Son retard dans l'étape, en secondes. */
  dt: number;
  /** Son instant d'apparition, posé par `minuter`. */
  t: number;
}

export interface TexteDuDessin {
  x: number;
  y: number;
  s: string;
  taille: number;
  c: Couleur;
  police: Police;
  aligne: CanvasTextAlign;
  gras: boolean;
  e: number;
  t: number;
}

export interface EtapeDuDessin {
  son: Son | null;
  /** Son départ, posé par `minuter`, en secondes. */
  t: number;
}

type Valeur<T> = T | ((x: number, y: number) => T);
const val = <T>(v: Valeur<T>, x: number, y: number): T => (typeof v === "function" ? (v as (x: number, y: number) => T)(x, y) : v);

interface OptionsDeTrait {
  pas?: number;
  r?: number;
  c?: Couleur;
  t0?: number;
  t1?: number;
}

export interface OptionsDeSemis {
  /** L'écart minimal entre deux points. */
  d?: number;
  r?: Valeur<number>;
  c?: Valeur<Couleur>;
  /** L'instant de chaque point dans son étape ; sinon tiré entre t0 et t1. */
  t?: ((x: number, y: number) => number) | null;
  t0?: number;
  t1?: number;
  /** Éclaircit après coup, ce qui garde l'écart. */
  proba?: ((x: number, y: number) => number) | null;
  essais?: number;
}

/** Le pinceau que reçoit un dessin. */
export interface Pinceau {
  rng: () => number;
  etape(son?: Son): void;
  point(x: number, y: number, r?: number, c?: Couleur, dt?: number): void;
  ligne(x1: number, y1: number, x2: number, y2: number, o?: OptionsDeTrait): void;
  trace(pts: readonly Pt[], o?: OptionsDeTrait & { ferme?: boolean }): void;
  cercle(cx: number, cy: number, R: number, o?: OptionsDeTrait): void;
  semer(dedans: (x: number, y: number) => boolean, boite: readonly [number, number, number, number], o?: OptionsDeSemis): void;
  disque(cx: number, cy: number, R: number, o?: OptionsDeSemis): void;
  spirale(
    cx: number,
    cy: number,
    n: number,
    o?: { ecart?: number; r?: number | ((u: number) => number); c?: Couleur | ((u: number) => Couleur); t0?: number; t1?: number },
  ): void;
  bille(cx: number, cy: number, R: number, c: Couleur, t: number): void;
  texte(x: number, y: number, s: string, o?: Partial<Pick<TexteDuDessin, "taille" | "c" | "police" | "aligne" | "gras">>): void;
}

export interface Planche {
  points: PointDuDessin[];
  textes: TexteDuDessin[];
  etapes: EtapeDuDessin[];
}

/** Un tirage reproductible, d'une graine en texte (mulberry32). */
export function rngDe(graine: string): () => number {
  let a = 0;
  for (const ch of graine) a = (a * 31 + ch.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function distSeg(x: number, y: number, [ax, ay]: Pt, [bx, by]: Pt): number {
  const dx = bx - ax;
  const dy = by - ay;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - u * dx, y - ay - u * dy);
}

export function distBord(x: number, y: number, pts: readonly Pt[]): number {
  let m = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) m = Math.min(m, distSeg(x, y, pts[j], pts[i]));
  return m;
}

export function dansPoly(x: number, y: number, pts: readonly Pt[]): boolean {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}

/** Une planche vierge, et le pinceau qui la remplit. */
export function planche(graine: string): { P: Pinceau } & Planche {
  const rng = rngDe(graine);
  const points: PointDuDessin[] = [];
  const textes: TexteDuDessin[] = [];
  const etapes: EtapeDuDessin[] = [{ son: null, t: 0 }];
  let etape = 0;
  const P: Pinceau = {
    rng,
    // Ouvre un élément important : tout ce qui suit apparaît ensemble, avec ce son.
    etape(son = "goutte") {
      etapes.push({ son, t: 0 });
      etape = etapes.length - 1;
    },
    point(x, y, r = 2, c = "encre", dt = 0) {
      points.push({ x, y, r, c, e: etape, dt, t: 0 });
    },
    ligne(x1, y1, x2, y2, o = {}) {
      const { pas = 7, r = 1.8, c = "encre", t0 = 0, t1 = t0 } = o;
      const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / pas));
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        P.point(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, r, c, t0 + (t1 - t0) * k);
      }
    },
    trace(pts, o = {}) {
      const { ferme = false, pas = 7, r = 1.8, c = "encre", t0 = 0, t1 = 0.5 } = o;
      const s = ferme ? [...pts, pts[0]] : pts;
      const cum = [0];
      for (let i = 1; i < s.length; i++) cum.push(cum[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
      const total = cum[cum.length - 1];
      const n = Math.max(1, Math.round(total / pas));
      let j = 1;
      for (let k = 0; k < (ferme ? n : n + 1); k++) {
        const d = (k * total) / n;
        while (j < s.length - 1 && cum[j] < d) j++;
        const L = cum[j] - cum[j - 1] || 1;
        const u = (d - cum[j - 1]) / L;
        P.point(s[j - 1][0] + (s[j][0] - s[j - 1][0]) * u, s[j - 1][1] + (s[j][1] - s[j - 1][1]) * u, r, c, t0 + ((t1 - t0) * k) / n);
      }
    },
    cercle(cx, cy, R, o = {}) {
      const { pas = 7, r = 1.8, c = "encre", t0 = 0, t1 = t0 } = o;
      const n = Math.max(3, Math.round((Math.PI * 2 * R) / pas));
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.PI * 2 * i) / n;
        P.point(cx + R * Math.cos(a), cy + R * Math.sin(a), r, c, t0 + ((t1 - t0) * i) / n);
      }
    },
    // Semis à écart minimal (bruit bleu). « proba » éclaircit après coup, ce qui garde l'écart.
    semer(dedans, boite, o = {}) {
      const { d = 5, r = 1.8, c = "encre", t = null, t0 = 0, t1 = 0.25, proba = null, essais = 14 } = o;
      const [x0, y0, x1, y1] = boite;
      const cell = d / Math.SQRT2;
      const gw = Math.ceil((x1 - x0) / cell) + 1;
      const gh = Math.ceil((y1 - y0) / cell) + 1;
      const grille: (Pt | undefined)[] = new Array(gw * gh);
      const nb = Math.ceil((((x1 - x0) * (y1 - y0)) / (d * d)) * essais);
      for (let k = 0; k < nb; k++) {
        const x = x0 + rng() * (x1 - x0);
        const y = y0 + rng() * (y1 - y0);
        const gx = Math.floor((x - x0) / cell);
        const gy = Math.floor((y - y0) / cell);
        let libre = true;
        for (let yy = Math.max(0, gy - 2); yy <= Math.min(gh - 1, gy + 2) && libre; yy++)
          for (let xx = Math.max(0, gx - 2); xx <= Math.min(gw - 1, gx + 2); xx++) {
            const q = grille[yy * gw + xx];
            if (q && (q[0] - x) ** 2 + (q[1] - y) ** 2 < d * d) {
              libre = false;
              break;
            }
          }
        // La place d'abord, la forme ensuite : la grille se lit en vingt-cinq cases, `dedans` parcourt
        // souvent un polygone entier. Les deux tests sont purs, donc l'ordre ne change aucun grain posé.
        if (!libre || !dedans(x, y)) continue;
        grille[gy * gw + gx] = [x, y];
        if (proba && rng() > proba(x, y)) continue;
        P.point(x, y, val(r, x, y), val(c, x, y), t ? t(x, y) : t0 + (t1 - t0) * rng());
      }
    },
    disque(cx, cy, R, o) {
      P.semer((x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= R * R, [cx - R, cy - R, cx + R, cy + R], o);
    },
    spirale(cx, cy, n, o = {}) {
      const { ecart = 5, r = 2, c = "encre", t0 = 0, t1 = 1 } = o;
      for (let i = 0; i < n; i++) {
        const rr = ecart * Math.sqrt(i + 0.5);
        const a = i * 2.39996;
        const u = i / Math.max(1, n - 1);
        P.point(cx + rr * Math.cos(a), cy + rr * Math.sin(a), typeof r === "function" ? r(u) : r, typeof c === "function" ? c(u) : c, t0 + (t1 - t0) * u);
      }
    },
    // Une bille : une sphère en pointillé fin, éclairée d'en haut à gauche, au bord net.
    bille(cx, cy, R, c, t) {
      P.semer((x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= R * R, [cx - R, cy - R, cx + R, cy + R], {
        d: Math.min(1.9, Math.max(0.75, R / 6)),
        r: Math.min(0.95, Math.max(0.45, R / 9)),
        c,
        essais: 24,
        proba: (x, y) => {
          const nx = (x - cx) / R;
          const ny = (y - cy) / R;
          return 0.5 + 0.5 * Math.min(1, Math.max(0, 0.4 + 0.5 * (nx * 0.6 + ny * 0.8) + 0.4 * (nx * nx + ny * ny)));
        },
        t: () => t + rng() * 0.02,
      });
      const n = Math.max(10, Math.round((Math.PI * 2 * R) / Math.min(2.4, Math.max(1, R / 4))));
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n;
        P.point(cx + R * Math.cos(a), cy + R * Math.sin(a), Math.min(0.9, Math.max(0.4, R / 11)), c, t + 0.01);
      }
    },
    texte(x, y, s, o = {}) {
      textes.push({ x, y, s, taille: 12.5, c: "gris", police: "mono", aligne: "center", gras: false, e: etape, t: 0, ...o });
    },
  };
  return { P, points, textes, etapes };
}

/**
 * Quand chaque point apparaît, et quand le dessin est posé, en secondes depuis
 * le début de sa révélation.
 *
 * Le décor (étape 0) se sème d'abord, de gauche à droite ; puis chaque élément
 * important, à intervalle régulier : posé quand il y en a peu, rapide quand on
 * compte — les 206 os tiennent en un peu plus de 3 s. Écrit les instants dans
 * la planche.
 */
export function minuter({ points, etapes, textes }: Planche): { fin: number } {
  const n = etapes.length - 1;
  const pas = n ? Math.min(0.42, Math.max(0.012, 3.2 / n)) : 0;
  const decor = points.some((p) => p.e === 0) ? 0.45 : 0;
  etapes.forEach((e, k) => {
    e.t = k === 0 ? 0 : decor + (k - 1) * pas;
  });
  let fin = 0;
  for (const p of points) {
    p.t = etapes[p.e].t + p.dt + (p.e === 0 ? 0.35 * (p.x / LARGEUR) : 0);
    fin = Math.max(fin, p.t);
  }
  for (const tx of textes) {
    tx.t = etapes[tx.e].t + 0.05;
    fin = Math.max(fin, tx.t);
  }
  return { fin: fin + ECLOSION };
}
