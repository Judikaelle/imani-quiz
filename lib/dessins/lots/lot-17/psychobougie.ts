/* 8bdcce53-419d-46de-9ada-5633cdaacc9d — Comment appelle-t-on le blocage mental qui empêche de percevoir un objet en dehors de son usage habituel — illustré par le problème de la bougie de Karl Duncker (1945) ? → La fixité fonctionnelle. Le problème résolu, vu de côté : les punaises vidées sur la table près des allumettes, la boîte clouée au mur en étagère, la bougie dessus, et la flamme. */
import { aplat, dansPoly, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "psychobougie";

const TABLE = 206;
// Le mur, à gauche, vu de côté.
const MUR = 52;
// La boîte, ouverte en haut, plaquée au mur.
const BX1 = 126, BHAUT = 124, BBAS = 152, PROF = 10;
const CLOUS = [132, 143];
// La bougie, debout dans la boîte.
const CX = 92, CL = 8, CTOP = 80;
const FLAMME: [number, number][] = [[CX, 44], [CX + 6, 58], [CX + 6.5, 66], [CX, 74], [CX - 6.5, 66], [CX - 6, 58]];
// Les punaises renversées sur la table.
const PUNAISES: [number, number][] = [[170, 0.3], [186, -0.4], [200, 0.9], [215, -0.2], [228, 1.4], [243, 0.5], [256, -0.7]];

/** Une punaise couchée : la tête ronde, la pointe de côté. */
function punaise(P: Pinceau, x: number, a: number, t: number) {
  const y = TABLE - 4;
  P.disque(x, y, 3.8, { d: 0.9, r: 0.6, c: "encre", t0: t, t1: t + 0.03 });
  P.ligne(x + 3.8 * Math.cos(a), y + 3.8 * Math.sin(a) * 0.3, x + 10 * Math.cos(a), y + 3.4, { pas: 1, r: 0.45, c: "encre", t0: t + 0.03 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le mur, et la table qui s'y appuie.
  P.semer((x) => x < MUR, [MUR - 10, 14, MUR, TABLE], { d: 2.2, r: 0.6, c: "gris", proba: (x) => (x > MUR - 2 ? 1 : 0.3) });
  P.ligne(MUR, TABLE, 340, TABLE, { pas: 3, r: 0.65, c: "gris" });

  // Les punaises, vidées sur la table.
  P.etape("tic");
  PUNAISES.forEach(([x, a], k) => punaise(P, x, a, (0.3 * k) / PUNAISES.length));

  // Les allumettes et leur boîte.
  P.etape("goutte");
  P.trace(rect(290, TABLE - 14, 334, TABLE), { ferme: true, pas: 1.3, r: 0.7, c: "encre" });
  P.semer((_x, y) => y < TABLE - 10, [291, TABLE - 13, 333, TABLE - 1], { d: 1.4, r: 0.55, c: "encre", proba: () => 0.5 });
  for (const [x0, x1] of [[268, 292], [276, 310]]) {
    const y = TABLE - (x1 > 300 ? 15.5 : 1.5);
    P.ligne(x0, y, x1, y, { pas: 1.2, r: 0.6, c: "encre" });
    P.disque(x0 - 1, y, 2, { d: 0.8, r: 0.6, c: "rouge" });
  }

  // La boîte, vidée et clouée au mur : une étagère.
  P.etape("souffle");
  aplat(P, rect(MUR, BHAUT, BX1, BBAS), "rose", { d: 1.6, r: 0.6, fond: 0.12, bord: 2 });
  P.trace([[MUR, BHAUT], [MUR, BBAS], [BX1, BBAS], [BX1, BHAUT]], { pas: 1.2, r: 0.85, c: "rose" });
  // Son ouverture, vue d'un peu au-dessus : elle est vide.
  P.trace([[MUR, BHAUT], [MUR + PROF, BHAUT - PROF], [BX1 + PROF, BHAUT - PROF], [BX1, BHAUT]], { pas: 1.2, r: 0.75, c: "rose" });
  P.trace([[BX1 + PROF, BHAUT - PROF], [BX1 + PROF, BBAS - PROF], [BX1, BBAS]], { pas: 1.2, r: 0.75, c: "rose" });

  // Deux punaises la tiennent : la tête dans la boîte, la pointe dans le mur.
  for (const y of CLOUS) {
    P.etape("tic");
    P.ligne(MUR + 5, y - 4, MUR + 5, y + 4, { pas: 0.9, r: 0.8, c: "encre" });
    P.ligne(MUR + 5, y, MUR - 6, y, { pas: 1, r: 0.55, c: "encre" });
  }

  // La bougie, debout dans la boîte : seul son haut dépasse.
  P.etape("goutte");
  aplat(P, rect(CX - CL, CTOP, CX + CL, BHAUT), (x) => (x > CX + 3 ? "gris" : "pale"), { d: 1.4, r: 0.7, fond: 0.3, bord: 2.5 });
  P.ligne(CX, CTOP, CX, CTOP - 5, { pas: 1, r: 0.6, c: "encre" });

  // La flamme.
  P.etape("carillon");
  P.semer((x, y) => dansPoly(x, y, FLAMME), [CX - 7, 43, CX + 7, 75], {
    d: 0.9,
    r: 0.65,
    c: (x, y) => (Math.abs(x - CX) < 2.6 && y > 55 ? "jaune" : "orange"),
    t: (_x, y) => (0.2 * (75 - y)) / 31,
  });
};

// La flamme vacille, plus fort à sa pointe.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "orange" && p.c !== "jaune") return [0, 0, 1, 1];
  const haut = Math.max(0, (75 - p.y) / 31);
  return [haut * 1.6 * Math.sin(t * 6) + haut * 0.6 * Math.sin(t * 13.7), -haut * 1.2 * Math.abs(Math.sin(t * 4.3)), 1, 1];
};
