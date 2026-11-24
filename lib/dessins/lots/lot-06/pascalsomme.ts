/* 5be48bc1-63a0-4611-9996-3fc6aad8c25d — Comment appelle-t-on le triangle formé par l'empilement des coefficients binomiaux en lignes successives, auquel un mathématicien du XVIIe siècle a consacré tout un traité ? → Le triangle de Pascal. Les cinq premières lignes descendent une à une, puis le 6 s'allume : la somme des deux 3 juste au-dessus de lui. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "pascalsomme";

const LIGNES = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]];
const DX = 52, DY = 44, Y0 = 26, R = 15;
const place = (l: number, k: number): [number, number] => [180 + (k - l / 2) * DX, Y0 + l * DY];
const SIX = place(4, 2), TROIS = [place(3, 1), place(3, 2)];

export const dessin: Dessin = (P) => {
  // Le décor : le contour du triangle, pâle.
  P.trace([[180, Y0 - 24], place(4, -0.75), place(4, 4.75)].map(([x, y], k) => [x, k ? y + 24 : y] as [number, number]), { ferme: true, pas: 3.4, r: 0.6, c: "pale" });
  // Les lignes descendent une à une ; le 6 manque encore.
  LIGNES.forEach((ligne, l) => {
    P.etape(l === 4 ? "goutte" : "tic");
    ligne.forEach((n, k) => {
      if (l === 4 && k === 2) return;
      const [x, y] = place(l, k);
      P.cercle(x, y, R, { pas: 2.2, r: 0.8, c: TROIS.some(([a, b]) => a === x && b === y) ? "encre" : "gris", t0: 0, t1: 0.15 });
      P.texte(x, y + 1, String(n), { police: "titre", taille: 19, c: "encre", gras: true });
    });
  });
  // 3 + 3 = 6 : les deux flèches convergent sur la case du dessous.
  P.etape("carillon");
  TROIS.forEach(([x, y]) => {
    P.cercle(x, y, R + 3, { pas: 2, r: 0.9, c: "rose" });
    const [ax, ay] = [x + (SIX[0] - x) * 0.36, y + (SIX[1] - y) * 0.36];
    const [bx, by] = [x + (SIX[0] - x) * 0.6, y + (SIX[1] - y) * 0.6];
    P.ligne(ax, ay, bx, by, { pas: 2, r: 1, c: "rose" });
  });
  P.disque(SIX[0], SIX[1], R, { d: 1.6, r: 0.75, c: "rose", proba: (x, y) => (Math.hypot(x - SIX[0], y - SIX[1]) > R - 3 ? 1 : 0) });
  P.texte(SIX[0], SIX[1] + 1, "6", { police: "titre", taille: 22, c: "rose", gras: true });
};

// La somme se refait sans fin : les deux 3 s'allument, puis le 6.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const phase = (t * 0.7) % 1;
  const enHaut = p.y < SIX[1] - R - 1;
  const fort = enHaut ? phase < 0.5 : phase >= 0.5;
  return [0, 0, fort ? 1.45 : 1, 1];
};
