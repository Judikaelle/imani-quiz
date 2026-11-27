/* 6d5540a9-1fd4-4869-a19d-d5dd4f17f2b1 — Quel pays correspond à ce drapeau ? → république populaire de Chine. Le drapeau rouge se pose sur sa hampe, puis la grande étoile, puis les quatre petites une à une, chacune une pointe tournée vers la grande. */
import { aplat, dansPoly, distBord, proche, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drapeauchine";
// Proportions officielles 3:2 ; le quart du haut côté hampe est une grille de 15 × 10. La grande étoile :
// centre (5, 5), rayon 3. Les petites : rayon 1, centres (10, 2), (12, 4), (12, 7), (10, 9), une pointe vers le centre de la grande.
const U = 8.4, X0 = 60, Y0 = 36, W = 30 * U, H = 20 * U, X1 = X0 + W, Y1 = Y0 + H;
const CHAMP = rect(X0, Y0, X1, Y1);
const G: [number, number] = [X0 + 5 * U, Y0 + 5 * U];
const PETITES: [number, number][] = [[10, 2], [12, 4], [12, 7], [10, 9]].map(([a, b]) => [X0 + a * U, Y0 + b * U]);
const etoile = (cx: number, cy: number, R: number, a0: number) =>
  Array.from({ length: 10 }, (_, k) => {
    const a = a0 + (k * Math.PI) / 5, r = k % 2 ? R * 0.382 : R;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const GRANDE = etoile(G[0], G[1], 3 * U, -Math.PI / 2);
const ETOILES = PETITES.map(([x, y]) => etoile(x, y, U, Math.atan2(G[1] - y, G[0] - x)));
const TOUTES = [GRANDE, ...ETOILES];
// Chaque étoile garde sa boîte, élargie de la marge : hors d'elle, inutile de mesurer — le champ se sème en 230 000 essais.
const BOITES = TOUTES.map((e) => [0, 1].flatMap((i) => [Math.min(...e.map((p) => p[i])) - 2.3, Math.max(...e.map((p) => p[i])) + 2.3]));
const horsEtoiles = (x: number, y: number) =>
  TOUTES.every((e, k) => {
    const [bx0, bx1, by0, by1] = BOITES[k];
    return x < bx0 || x > bx1 || y < by0 || y > by1 || (!dansPoly(x, y, e) && distBord(x, y, e) > 2.2);
  });
export const dessin: Dessin = (P) => {
  // Le décor : la hampe, et le bord du drapeau.
  P.ligne(X0 - 6, Y0 - 10, X0 - 6, 228, { pas: 1.8, r: 1, c: "gris" });
  P.bille(X0 - 6, Y0 - 13, 3.5, "gris", 0);
  P.trace(CHAMP, { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // Le champ rouge, qui laisse la place des étoiles.
  P.etape("souffle");
  P.semer(horsEtoiles, [X0, Y0, X1, Y1], {
    d: 1.6,
    r: 0.75,
    c: "rouge",
    proba: (x, y) => 0.42 + 0.58 * Math.exp(-distBord(x, y, CHAMP) / 3),
    t: (x) => (0.25 * (x - X0)) / W,
  });
  // La grande étoile.
  P.etape("goutte");
  aplat(P, GRANDE, "jaune", { d: 1.05, r: 0.75, fond: 0.75, bord: 2.5 });
  // Les quatre petites, une à une ; la dernière fait les cinq.
  ETOILES.forEach((e, k) => {
    P.etape(k === 3 ? "carillon" : "goutte");
    P.semer((x, y) => dansPoly(x, y, e), [PETITES[k][0] - U, PETITES[k][1] - U, PETITES[k][0] + U, PETITES[k][1] + U], { d: 0.85, r: 0.6, c: "jaune" });
  });
};
// Le drapeau flotte, immobile contre la hampe ; les petites étoiles s'allument tour à tour.
export const vie: Vie = (p, _i, t) => {
  if (p.x < X0 - 1) return [0, 0, 1, 1];
  const u = (p.x - X0) / W;
  const dy = 3.2 * u * Math.sin(t * 2.2 - (p.x - X0) * 0.035);
  const petite = p.c === "jaune" && p.x > G[0] + 3 * U + 2;
  const s = petite && proche(p.x, p.y, PETITES) === Math.floor(t * 1.4) % 4 ? 1.5 : 1;
  return [0, dy, s, 1];
};
