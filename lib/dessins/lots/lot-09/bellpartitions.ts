/* 3d51e1bc-e8d1-4cff-aac6-9caeb4659abe — Que comptent les nombres de Bell (1, 1, 2, 5, 15, 52...) en combinatoire ? → Le nombre de partitions d'un ensemble à n éléments. Cinq fois les trois mêmes lettres a, b, c, regroupés chaque fois autrement : tous seuls, trois paires avec un isolé, tous ensemble — les cinq partitions, B3 = 5. */
import { distBord, distSeg, dansPoly, proche, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "bellpartitions";

const Y = 100, ECART = 66;
const CENTRES: [number, number][] = Array.from({ length: 5 }, (_, k) => [180 + (k - 2) * ECART, Y]);
// a en haut, b en bas à gauche, c en bas à droite.
const place = ([x, y]: [number, number]) => [[x, y - 17], [x - 17, y + 13], [x + 17, y + 13]] as [number, number][];
// Les cinq partitions de {a, b, c}.
const PARTITIONS = [[[0], [1], [2]], [[0, 1], [2]], [[0, 2], [1]], [[1, 2], [0]], [[0, 1, 2]]];
const LETTRES = ["a", "b", "c"];
// La distance d'un point à un bloc (un point, un segment ou un triangle).
const distBloc = (x: number, y: number, pts: [number, number][]) =>
  pts.length === 1 ? Math.hypot(x - pts[0][0], y - pts[0][1]) : pts.length === 2 ? distSeg(x, y, pts[0], pts[1]) : dansPoly(x, y, pts) ? 0 : distBord(x, y, pts);

export const dessin: Dessin = (P) => {
  // Le décor : les trois éléments, cinq fois aux mêmes places.
  CENTRES.forEach((c) => place(c).forEach(([x, y], e) => P.texte(x, y + 1, LETTRES[e], { police: "sans", taille: 16, c: "encre", gras: true })));
  P.ligne(24, Y + 44, 336, Y + 44, { pas: 3.4, r: 0.6, c: "pale" });
  // Une partition par étape : chaque bloc entouré de son trait.
  PARTITIONS.forEach((blocs, k) => {
    P.etape(k === 4 ? "carillon" : "goutte");
    const pts = place(CENTRES[k]);
    for (const bloc of blocs) {
      const sommets = bloc.map((e) => pts[e]);
      P.semer(
        (x, y) => { const d = distBloc(x, y, sommets); return d > 9.5 && d < 11.5; },
        [CENTRES[k][0] - 34, Y - 34, CENTRES[k][0] + 34, Y + 34],
        { d: 1.5, r: 0.75, c: "rose", t0: 0, t1: 0.2 },
      );
    }
    if (k === 4) P.texte(180, 190, "5 partitions", { police: "sans", gras: true, taille: 20, c: "rose" });
  });
};

// Les cinq regroupements s'allument l'un après l'autre.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const k = proche(p.x, p.y, CENTRES);
  return [0, 0, k === Math.floor(t * 1.4) % 5 ? 1.6 : 1, 1];
};
