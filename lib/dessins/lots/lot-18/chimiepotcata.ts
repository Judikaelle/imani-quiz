/* c4c3f761-ca45-40b8-bd9b-2fc6693e3aa9 — Quel élément de la ligne d'échappement d'une voiture transforme le monoxyde de carbone, les hydrocarbures imbrûlés et les oxydes d'azote en dioxyde de carbone, en eau et en diazote, grâce à de fines couches de platine, de palladium et de rhodium ? → Le pot catalytique. Sur la ligne d'échappement, le pot et son nid d'abeilles : les gaz sales entrent en gris, le pot chauffe, et ils ressortent propres, en bleu. */
import { dist, forme, poly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimiepotcata";

const Y = 124;
const HT = 9;
// Le pot : un tonneau allongé, entre deux cônes.
const X0 = 116, X1 = 244, RY = 48;
const POT = (x: number, y: number) => {
  if (x < X0 - 18 || x > X1 + 18) return false;
  const bout = x < X0 ? (X0 - x) / 18 : x > X1 ? (x - X1) / 18 : 0;
  const h = RY - (RY - HT) * bout;
  return Math.abs(y - Y) <= h;
};
// Le nid d'abeilles : des alvéoles hexagonales dans le pot.
const ALV: [number, number][] = [];
for (let r = -3; r <= 3; r++) for (let k = -5; k <= 5; k++) {
  const x = 180 + k * 11 + (r % 2 ? 5.5 : 0), y = Y + r * 9.5;
  if (x > X0 + 6 && x < X1 - 6 && Math.abs(y - Y) < RY - 7) ALV.push([x, y]);
}
const IN: [number, number][] = [[34, Y], [62, Y], [90, Y]];
const OUT: [number, number][] = [[270, Y], [298, Y], [326, Y]];

export const dessin: Dessin = (P) => {
  // Le décor : la ligne d'échappement, de part et d'autre du pot.
  for (const s of [-1, 1]) {
    P.ligne(20, Y + s * HT, X0 - 18, Y + s * HT, { pas: 3, r: 0.6, c: "pale" });
    P.ligne(X1 + 18, Y + s * HT, 340, Y + s * HT, { pas: 3, r: 0.6, c: "pale" });
  }
  // Le pot.
  P.etape("souffle");
  forme(P, POT, [X0 - 18, Y - RY, X1 + 18, Y + RY], "encre", { d: 1.6, fond: 0.04, e: 2.2 });
  // Son nid d'abeilles.
  P.etape("souffle");
  ALV.forEach(([x, y], k) => P.trace(poly(6, x, y, 5, Math.PI / 6), { ferme: true, pas: 1.6, r: 0.5, c: "gris", t0: 0.004 * k, t1: 0.004 * k + 0.05 }));
  // Les gaz sales entrent.
  P.etape("goutte");
  for (const [x, y] of IN) P.disque(x, y, 7, { d: 1.5, r: 0.85, c: "gris" });
  P.texte(58, Y - 38, "CO HC NOx", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Le pot chauffe : il ne travaille qu'une fois chaud.
  P.etape("souffle");
  ALV.forEach(([x, y]) => P.disque(x, y, 2.6, { d: 1.1, r: 0.6, c: () => (P.rng() < 0.5 ? "orange" : "jaune") }));
  // La réponse : ils ressortent propres.
  P.etape("carillon");
  for (const [x, y] of OUT) P.disque(x, y, 7, { d: 1.5, r: 0.85, c: "bleu" });
  P.texte(302, Y - 38, "CO₂ H₂O N₂", { police: "sans", gras: true, taille: 14, c: "bleu" });
};

// Les bouffées avancent dans le tuyau ; les alvéoles chaudes rougeoient tour à tour.
export const vie: Vie = (p, _i, t) => {
  if ((p.e === 3 || p.e === 5) && Math.abs(p.y - Y) < 8) {
    const k = Math.round((p.x - 34) / 28);
    return [2.5 * Math.sin(t * 2.4 - k * 1.1), 0, 1, 1];
  }
  if (p.e === 4) {
    const k = ALV.findIndex(([x, y]) => dist(p.x, p.y, x, y) <= 3);
    return [0, 0, 1 + 0.45 * Math.max(0, Math.sin(t * 2 + k * 2.4)), 1];
  }
  return [0, 0, 1, 1];
};
