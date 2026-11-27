/* 66224cbf-83e3-4692-92b0-4bfe4e16b35f — Qui a formulé la théorie de la relativité générale ? → Albert Einstein. L'espace-temps en quadrillage, creusé en entonnoir par la masse qui s'y pose au carillon, avec l'année de la théorie, 1915. */
import { sphere, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physiquecourbure";

const N = 17, CX = 180, CY = 88;
const R = 26;
/** Le creux, en pixels, à la distance r du centre (r = 1 au bord du drap). */
const creux = (r: number) => 84 * (1 / (1 + (r / 0.36) ** 2) - 1 / (1 + (1.45 / 0.36) ** 2));
/** Un point du drap (u à droite, v vers l'avant, de −1 à 1) vu un peu de haut. */
const vue = (u: number, v: number): [number, number, number] => {
  const k = 0.78 + 0.22 * (v + 1) / 2;
  const d = creux(Math.hypot(u, v));
  return [CX + 158 * u * k, CY + 64 * v + d, d];
};
const FOND = vue(0, 0)[1];
const BX = CX, BY = FOND - R + 2;
// Les points de chaque ligne, calculés une fois : la vie les retrouve pour creuser plus ou moins.
const lignes = (travers: boolean) =>
  Array.from({ length: N }, (_, j) => {
    const a = -1 + (2 * j) / (N - 1);
    return Array.from({ length: 90 }, (_, k) => {
      const b = -1 + (2 * k) / 89;
      return travers ? vue(b, a) : vue(a, b);
    }).filter(([x, y]) => Math.hypot(x - BX, y - BY) > R + 2.5);
  });
const LONG = lignes(true), LARGE = lignes(false);
const PROFONDEUR = new Map<string, number>();
for (const l of [...LONG, ...LARGE]) for (const [x, y, d] of l) PROFONDEUR.set(`${x},${y}`, d);

export const dessin: Dessin = (P) => {
  // Le drap, rangée par rangée, du fond vers l'avant.
  LONG.forEach((l, j) => {
    P.etape("tic");
    l.forEach(([x, y], k) => P.point(x, y, 0.55 + 0.35 * ((j + 1) / N), "indigo", (0.15 * k) / l.length));
  });
  // Les lignes en travers, qui plongent toutes vers le centre.
  P.etape("souffle");
  LARGE.forEach((l) => l.forEach(([x, y], k) => P.point(x, y, 0.65, "indigo", (0.25 * k) / l.length)));
  // La masse se pose au fond du creux.
  P.etape("carillon");
  sphere(P, BX, BY, R, "rose", "violet", { d: 1.3 });
  P.texte(296, 214, "1915", { police: "titre", taille: 30, c: "rose" });
};

// Le creux respire avec la masse : elle s'enfonce un peu, le drap la suit.
const enfonce = (t: number) => 0.07 * Math.sin(t * 1.3);
export const vie: Vie = (p, _i, t) => {
  // La masse est la dernière étape ; les points du drap retrouvent leur profondeur.
  const d = p.e === N + 2 ? creux(0) : PROFONDEUR.get(`${p.x},${p.y}`) ?? 0;
  return [0, d * enfonce(t), 1, 1];
};
