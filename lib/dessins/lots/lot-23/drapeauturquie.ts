/* b96ae824-fc24-409d-b006-9d7dcc5fc584 — Quel pays correspond à ce drapeau ? → Turquie. Le drapeau turc à ses proportions légales : le champ rouge, puis le croissant blanc près de la hampe, puis l'étoile qui pointe dans son ouverture. */
import { dansPoly, dist, distBord, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drapeauturquie";
// Proportions de la loi de 1936, en hauteur G : longueur 1,5 G ; cercle extérieur du croissant centré à 0,5 G de la hampe,
// diamètre 0,5 G ; cercle intérieur décalé de 1/16 G, diamètre 0,4 G ; étoile inscrite dans un cercle de 0,25 G,
// centrée à 0,8208 G, une branche pointée vers la hampe (d'après le tracé officiel, viewBox 90000 × 60000).
const X0 = 76, Y0 = 26, G = 150, W = 1.5 * G, X1 = X0 + W, Y1 = Y0 + G, YM = Y0 + G / 2;
const EXT = { x: X0 + 0.5 * G, r: 0.25 * G };
const INT = { x: X0 + 0.5625 * G, r: 0.2 * G };
const ETOILE = { x: X0 + (49250 / 60000) * G, R: 0.125 * G };
const BRANCHES: [number, number][] = Array.from({ length: 10 }, (_, k): [number, number] => {
  const a = Math.PI + (k * Math.PI) / 5;
  const r = k % 2 ? ETOILE.R * 0.382 : ETOILE.R;
  return [ETOILE.x + r * Math.cos(a), YM + r * Math.sin(a)];
});
const CHAMP = rect(X0, Y0, X1, Y1);
const dansCroissant = (x: number, y: number) => dist(x, y, EXT.x, YM) <= EXT.r && dist(x, y, INT.x, YM) > INT.r;
// Pré-test par la boîte de l'étoile : loin d'elle, ni polygone ni distance à calculer.
const PRES_ETOILE = (x: number, y: number) => Math.abs(x - ETOILE.x) < ETOILE.R + 12 && Math.abs(y - YM) < ETOILE.R + 12;
const dansEtoile = (x: number, y: number) => PRES_ETOILE(x, y) && dansPoly(x, y, BRANCHES);
const loinEtoile = (x: number, y: number) => (PRES_ETOILE(x, y) ? distBord(x, y, BRANCHES) : 99);
// La distance au bord du champ, un rectangle.
const bordChamp = (x: number, y: number) => Math.min(x - X0, X1 - x, y - Y0, Y1 - y);
// La distance au croissant, pour un point qui n'y est pas.
const horsCroissant = (x: number, y: number) => Math.max(dist(x, y, EXT.x, YM) - EXT.r, INT.r - dist(x, y, INT.x, YM));
// Le rouge s'arrête à un pas du blanc, pour que le croissant et l'étoile se lisent par leur bord.
const rouge = (x: number, y: number) =>
  !dansCroissant(x, y) && !dansEtoile(x, y) && horsCroissant(x, y) > 1.6 && loinEtoile(x, y) > 1.6;
export const dessin: Dessin = (P) => {
  // Le décor : la hampe, et le bord du drapeau.
  P.ligne(X0 - 6, Y0 - 10, X0 - 6, 228, { pas: 1.8, r: 1, c: "gris" });
  P.bille(X0 - 6, Y0 - 13, 3.5, "gris", 0);
  P.trace(CHAMP, { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // Le champ rouge, qui laisse deux formes en blanc.
  P.etape("souffle");
  P.semer(rouge, [X0, Y0, X1, Y1], {
    d: 1.5,
    r: 0.75,
    c: "rouge",
    proba: (x, y) => 0.32 + 0.68 * Math.exp(-Math.min(bordChamp(x, y), horsCroissant(x, y), loinEtoile(x, y)) / 2.6),
    t: (x) => (0.25 * (x - X0)) / W,
  });
  // Un liseré rouge serré autour du croissant et de l'étoile.
  for (let k = 0; k < 220; k++) {
    const a = (2 * Math.PI * k) / 220;
    const [ex, ey] = [EXT.x + (EXT.r + 1.8) * Math.cos(a), YM + (EXT.r + 1.8) * Math.sin(a)];
    if (dist(ex, ey, INT.x, YM) > INT.r) P.point(ex, ey, 0.75, "rouge", 0.25 * (ex - X0) / W);
    const [ix, iy] = [INT.x + (INT.r - 1.8) * Math.cos(a), YM + (INT.r - 1.8) * Math.sin(a)];
    if (dist(ix, iy, EXT.x, YM) < EXT.r) P.point(ix, iy, 0.75, "rouge", 0.25 * (ix - X0) / W);
  }
  P.trace(
    BRANCHES.map(([x, y]): [number, number] => [ETOILE.x + (x - ETOILE.x) * 1.12, YM + (y - YM) * 1.12]),
    { ferme: true, pas: 1.3, r: 0.75, c: "rouge", t0: 0.15, t1: 0.25 },
  );
  // Le croissant, la lune.
  P.etape("goutte");
  P.semer(dansCroissant, [EXT.x - EXT.r, YM - EXT.r, EXT.x + EXT.r, YM + EXT.r], { d: 2.2, r: 0.55, c: "pale", proba: () => 0.75, t: (_x, y) => (0.2 * (y - Y0)) / G });
  // L'étoile, dans son ouverture : c'est elle qui fait le drapeau turc.
  P.etape("carillon");
  P.semer(dansEtoile, [ETOILE.x - ETOILE.R, YM - ETOILE.R, ETOILE.x + ETOILE.R, YM + ETOILE.R], { d: 1.6, r: 0.55, c: "pale", proba: () => 0.85 });
  P.trace(BRANCHES, { ferme: true, pas: 1.6, r: 0.5, c: "pale" });
  P.texte(X0 + W / 2, Y1 + 30, "Turquie", { police: "sans", gras: true, taille: 18, c: "rouge" });
};
// Le drapeau flotte : immobile contre la hampe, l'onde grandit vers le bord libre.
export const vie: Vie = (p, _i, t) => {
  if (p.x < X0 - 1) return [0, 0, 1, 1];
  const u = (p.x - X0) / W;
  return [0, 3.2 * u * Math.sin(t * 2.2 - (p.x - X0) * 0.035), 1, 1];
};
