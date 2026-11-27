/* 94b4c1a2-59b9-4fe0-90d0-9706437b414e — Comment appelle-t-on la technique numérique qui enregistre les gestes d'un acteur couvert de marqueurs pour animer un personnage de synthèse, utilisée par exemple pour créer Gollum dans « Le Seigneur des anneaux » ? → La capture de mouvement (motion capture). L'acteur accroupi, semé de marqueurs, et à côté le même squelette dans la même pose, que la créature habille au carillon : les deux tendent le bras ensemble. */
import { distSeg, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "cinemaserkis";

const SOL = 192, ECH = 1.35;
const XA = 84, XC = 248;
// La pose, accroupie et tournée vers la droite, pieds à y = 0.
const J = {
  tete: [22, -98], cou: [12, -82], dos: [-8, -68], bassin: [-14, -40],
  coude1: [36, -66], main1: [58, -76], coude2: [6, -56], main2: [22, -32],
  genou1: [16, -28], cheville1: [8, -2], genou2: [-4, -20], cheville2: [-26, -2],
} as const;
type Nom = keyof typeof J;
const OS: [Nom, Nom][] = [
  ["cou", "dos"], ["dos", "bassin"],
  ["cou", "coude1"], ["coude1", "main1"],
  ["cou", "coude2"], ["coude2", "main2"],
  ["bassin", "genou1"], ["genou1", "cheville1"],
  ["bassin", "genou2"], ["genou2", "cheville2"],
];
const BRAS: Nom[] = ["coude1", "main1"];
const at = (x0: number, n: Nom): [number, number] => [x0 + ECH * J[n][0], SOL + ECH * J[n][1]];

/** Un corps : chaque os épaissi, la tête en disque, les pieds posés. */
function corps(P: Pinceau, x0: number, membre: number, tronc: number, tete: number, c: Couleur) {
  const dedans = (x: number, y: number) => {
    const [hx, hy] = at(x0, "tete");
    if (Math.hypot(x - hx, y - hy) <= tete) return true;
    return OS.some(([a, b], k) => distSeg(x, y, at(x0, a), at(x0, b)) <= (k < 2 ? tronc : membre));
  };
  const e = 2.2;
  P.semer(dedans, [x0 - 50, SOL - 160, x0 + 95, SOL + 2], {
    d: 1.35,
    r: 0.7,
    c,
    proba: (x, y) => (!dedans(x + e, y) || !dedans(x - e, y) || !dedans(x, y + e) || !dedans(x, y - e) ? 1 : 0.28),
  });
  for (const k of ["cheville1", "cheville2"] as const) {
    const [x, y] = at(x0, k);
    P.ligne(x - 3, y + 2, x + 13, y + 2, { pas: 1.3, r: 0.9, c });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol du plateau.
  P.ligne(24, SOL + 4, 336, SOL + 4, { pas: 3.4, r: 0.6, c: "pale" });
  // L'acteur, dans sa combinaison.
  P.etape("souffle");
  corps(P, XA, 7.5, 12, 14, "encre");
  P.texte(XA, SOL + 24, "Andy Serkis", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Les marqueurs, un par articulation.
  (Object.keys(J) as Nom[]).forEach((n) => {
    P.etape("tic");
    const [x, y] = at(XA, n);
    P.bille(x, y, 3.4, "jaune", 0);
  });
  // Le squelette qu'ils dessinent, recopié à côté, dans la même pose.
  P.etape("goutte");
  for (const [a, b] of OS) {
    const [p, q] = [at(XC, a), at(XC, b)];
    P.ligne(p[0], p[1], q[0], q[1], { pas: 2.2, r: 0.75, c: "jaune", t0: 0, t1: 0.2 });
  }
  (Object.keys(J) as Nom[]).forEach((n) => {
    const [x, y] = at(XC, n);
    P.point(x, y, 2.2, "jaune", 0.2);
  });
  // La créature l'habille : maigre, grosse tête, grands yeux.
  P.etape("carillon");
  corps(P, XC, 4, 7, 18, "rose");
  const [hx, hy] = at(XC, "tete");
  P.bille(hx + 3, hy - 3, 4.2, "encre", 0.1);
  P.bille(hx + 13, hy - 3, 4.2, "encre", 0.1);
  P.texte(XC, SOL + 24, "Gollum", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le même geste des deux côtés : le bras tendu monte et descend, chez l'acteur et chez la créature.
const pres = (x0: number, x: number, y: number) => {
  let m = Infinity, k = -1;
  OS.forEach(([a, b], i) => {
    const d = distSeg(x, y, at(x0, a), at(x0, b));
    if (d < m) [m, k] = [d, i];
  });
  for (const n of BRAS) {
    const [bx, by] = at(x0, n);
    if (Math.hypot(x - bx, y - by) < 6) return true;
  }
  return m < 11 && (k === 2 || k === 3) && Math.hypot(x - at(x0, "cou")[0], y - at(x0, "cou")[1]) > 9;
};
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0 || p.y > SOL) return [0, 0, 1, 1];
  const x0 = p.x < 180 ? XA : XC;
  if (!pres(x0, p.x, p.y)) return [0, 0, 1, 1];
  const [cx, cy] = at(x0, "cou");
  return [...tourne(p, cx, cy, -0.16 * (0.5 + 0.5 * Math.sin(t * 1.6))), 1, 1];
};
