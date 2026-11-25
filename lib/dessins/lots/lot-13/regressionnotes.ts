/* f1deef01-3129-4baf-93b3-36af9cdb7062 — Le phénomène statistique par lequel une mesure extrême a tendance à être suivie d'une mesure moins extrême, sans cause particulière, s'appelle : → La régression vers la moyenne. Les notes d'une classe à deux devoirs, groupées autour de la moyenne : la note exceptionnelle du premier est suivie, au second, d'une note qui revient vers la ligne de la moyenne. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "regressionnotes";

const MOY = 128, ECART = 17;
const COL1 = 92, COL2 = 214;
const HAUT1: [number, number] = [COL1, 44];
const HAUT2: [number, number] = [COL2, 108];

// Une classe de vingt notes autour de la moyenne, sans extrême.
const classe = (P: Pinceau, cx: number, eviter: [number, number]) => {
  const deja: [number, number][] = [eviter];
  while (deja.length < 21) {
    const g = Math.sqrt(-2 * Math.log(1 - P.rng())) * Math.cos(2 * Math.PI * P.rng());
    const x = cx - 26 + 52 * P.rng(), y = MOY + ECART * Math.max(-1.7, Math.min(1.7, g));
    if (deja.some(([a, b]) => Math.hypot(a - x, b - y) < 7.5)) continue;
    deja.push([x, y]);
  }
  deja.slice(1).forEach(([x, y], k) => P.point(x, y, 2.3, "gris", 0.012 * k));
};

export const dessin: Dessin = (P) => {
  // Le décor : les deux copies, la première et la seconde.
  [COL1, COL2].forEach((cx, k) => {
    P.trace([[cx - 11, 186], [cx + 5, 186], [cx + 11, 192], [cx + 11, 214], [cx - 11, 214]], { ferme: true, pas: 2, r: 0.7, c: "gris" });
    for (const y of [194, 200, 206]) P.ligne(cx - 7, y, cx + 7, y, { pas: 2.4, r: 0.5, c: "pale" });
    P.texte(cx + 22, 202, String(k + 1), { police: "titre", taille: 18, c: "gris", aligne: "left" });
  });
  // Le premier devoir : la classe, et une note exceptionnelle.
  P.etape("souffle");
  classe(P, COL1, HAUT1);
  P.etape("goutte");
  P.bille(HAUT1[0], HAUT1[1], 4.8, "rose", 0);
  // La moyenne.
  P.etape("goutte");
  P.ligne(44, MOY, 340, MOY, { pas: 3.6, r: 1, c: "encre", t0: 0, t1: 0.25 });
  P.texte(340, MOY - 13, "moyenne", { police: "sans", gras: true, taille: 14, c: "encre", aligne: "right" });
  // Le second devoir : la même classe.
  P.etape("souffle");
  classe(P, COL2, HAUT2);
  // La réponse : la même personne revient vers la moyenne.
  P.etape("carillon");
  const [ax, ay, bx, by] = [HAUT1[0] + 9, HAUT1[1] + 4, HAUT2[0] - 10, HAUT2[1] - 4];
  for (let j = 0; j <= 40; j++) {
    const u = j / 40, x = ax + (bx - ax) * u, y = ay + (by - ay) * u - 22 * Math.sin(Math.PI * u);
    P.point(x, y, 1, "rose", 0.3 * u);
  }
  for (const [dx, dy] of [[-8, -2], [-2, -8]]) P.ligne(bx, by, bx + dx, by + dy, { pas: 1.5, r: 1, c: "rose", t0: 0.3, t1: 0.32 });
  P.bille(HAUT2[0], HAUT2[1], 4.8, "rose", 0.32);
};

// Chaque note de la classe tremble à sa façon — la part de hasard ; une lueur suit la flèche.
export const vie: Vie = (p, i, t) => {
  if (p.e === 1 || p.e === 4) return [0, 1.3 * Math.sin(t * 1.6 + i * 2.1), 1, 1];
  if (p.c === "rose" && p.e === 5 && p.x > HAUT1[0] + 6 && p.x < HAUT2[0] - 6) {
    const u = p.x - (HAUT1[0] + ((t * 60) % (HAUT2[0] - HAUT1[0])));
    return [0, 0, 1 + 0.7 * Math.exp(-(u * u) / 60), 1];
  }
  return [0, 0, 1, 1];
};
