/* 61782319-b4dd-4625-a3b3-c849b95753a1 — Comment appelle-t-on la branche des mathématiques qui étudie les propriétés des objets conservées par déformation continue, sans déchirure ni recollage ? → La topologie. Une tasse se déforme, sans être percée ni découpée, en trois temps jusqu'au donut : son seul trou, l'anse, reste rose d'un bout à l'autre. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mathstopologie";

const YC = 112;
// Trois temps de la déformation : la tasse, une forme de passage, le donut.
// rc : centre du trou ; d, W, H : le corps (écart au trou, largeur, hauteur) ; Ro, Ri : l'anneau.
const TEMPS = [
  { rc: 98, d: 45, W: 62, H: 70, Ro: 21, Ri: 11 },
  { rc: 204, d: 36, W: 40, H: 44, Ro: 30, Ri: 14 },
  { rc: 294, d: 0, W: 0, H: 0, Ro: 43, Ri: 18 },
];
type Temps = (typeof TEMPS)[number];

const dansCorps = ({ rc, d, W, H }: Temps, x: number, y: number) => {
  if (!W) return false;
  const v = (y - YC) / (H / 2);
  if (Math.abs(v) > 1) return false;
  let hw = (W / 2) * (1 - 0.12 * (v + 1));
  if (v > 0.55) hw *= Math.sqrt(1 - ((v - 0.55) / 0.45) ** 2);
  return Math.abs(x - (rc - d)) <= hw;
};
const dansTrou = ({ rc, Ri }: Temps, x: number, y: number) => Math.hypot(x - rc, y - YC) < Ri;
const dedans = (T: Temps) => (x: number, y: number) => !dansTrou(T, x, y) && (Math.hypot(x - T.rc, y - YC) <= T.Ro || dansCorps(T, x, y));

export const dessin: Dessin = (P) => {
  // Le décor : la table où tout se passe.
  P.ligne(20, YC + 48, 340, YC + 48, { pas: 3.4, r: 0.6, c: "pale" });
  // Et les deux flèches du passage, de l'une à l'autre.
  for (const x of [128, 236]) {
    P.ligne(x, YC - 52, x + 22, YC - 52, { pas: 2.6, r: 0.6, c: "gris" });
    for (const s of [-1, 1]) P.ligne(x + 22, YC - 52, x + 17, YC - 52 + s * 4, { pas: 2, r: 0.6, c: "gris" });
  }
  TEMPS.forEach((T, k) => {
    P.etape(k === TEMPS.length - 1 ? "carillon" : "goutte");
    const x0 = T.rc - Math.max(T.Ro, T.d + T.W / 2) - 2;
    forme(P, dedans(T), [x0, YC - 46, T.rc + T.Ro + 2, YC + 46], "orange", { d: 1.4, fond: 0.2, t: (x) => (0.25 * (x - x0)) / 96 });
    // Son trou, le seul : rose du début à la fin.
    P.cercle(T.rc, YC, T.Ri + 0.4, { pas: 1.6, r: 0.85, c: "rose", t0: 0.25, t1: 0.3 });
  });
  P.texte(294, YC + 64, "1 trou", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// La géométrie du caoutchouc : chaque forme s'écrase et s'étire, tour à tour, sans se déchirer.
export const vie: Vie = (p, _i, t) => {
  const T = TEMPS[p.e - 1];
  if (!T) return [0, 0, 1, 1];
  const cx = T.rc - T.d / 2;
  const a = 0.05 * Math.sin(t * 1.8 - p.e * 1.1);
  return [(p.x - cx) * a, -(p.y - YC) * a, 1, 1];
};
