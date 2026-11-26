/* dee8aaa0-1c28-426f-9c2f-3b5153b6d005 — Quel astronome a formulé les lois du mouvement des planètes, en particulier leurs orbites elliptiques ? → Johannes Kepler. Le cercle parfait qu'on croyait, autour du Soleil ; les relevés tombent à côté, et l'ellipse passe par eux, le Soleil à l'un de ses foyers. */
import { sphere, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "keplerellipse";

// Le Soleil, et le cercle qu'on croyait.
const SX = 130, SY = 120, R = 95;
// L'ellipse : le Soleil à son foyer de gauche, l'orbite étirée vers la droite.
const A = 110, B = 85, C = Math.sqrt(A * A - B * B), EXC = C / A;
const CX = SX + C, CY = SY;
const surEllipse = (E: number): [number, number] => [CX + A * Math.cos(E), CY - B * Math.sin(E)];
// Six relevés, tous sur l'ellipse, aucun sur le cercle.
const RELEVES = [0, 40, 75, 135, 225, 300].map((d) => surEllipse((d * Math.PI) / 180));
// La planète part du point le plus proche du Soleil.
const PERI: [number, number] = [CX - A, CY];

export const dessin: Dessin = (P) => {
  // Le Soleil.
  P.etape("goutte");
  sphere(P, SX, SY, 12, "jaune", "orange", { d: 1.1 });
  // Le cercle parfait, qu'on croyait depuis l'Antiquité.
  P.etape("faux");
  P.cercle(SX, SY, R, { pas: 4.6, r: 0.85, c: "gris", t0: 0, t1: 0.3 });
  P.texte(52, 30, "cercle", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Les relevés, un par un : aucun ne tombe sur le cercle.
  RELEVES.forEach(([x, y]) => {
    P.etape("tic");
    P.ligne(x - 4, y - 4, x + 4, y + 4, { pas: 1.4, r: 0.8, c: "encre" });
    P.ligne(x - 4, y + 4, x + 4, y - 4, { pas: 1.4, r: 0.8, c: "encre" });
  });
  // L'ellipse passe par tous, et une planète la parcourt.
  P.etape("carillon");
  const bord = Array.from({ length: 120 }, (_, k): [number, number] => surEllipse((k * 2 * Math.PI) / 120));
  P.trace(bord, { ferme: true, pas: 2.2, r: 0.95, c: "rose", t0: 0, t1: 0.35 });
  P.bille(PERI[0], PERI[1], 4.2, "encre", 0.35);
  P.texte(300, 36, "ellipse", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// La planète parcourt l'ellipse, vite près du Soleil, lentement loin de lui ; le Soleil respire.
const ORBITE: Vie = (_p, _i, t) => {
  const M = (t * 0.55) % (2 * Math.PI);
  let E = M;
  for (let k = 0; k < 8; k++) E -= (E - EXC * Math.sin(E) - M) / (1 - EXC * Math.cos(E));
  return [A * (1 - Math.cos(E)), B * Math.sin(E), 1, 1];
};
export const vie: Vie = vies.selon(
  [(p) => p.c === "encre" && Math.hypot(p.x - PERI[0], p.y - PERI[1]) < 5, ORBITE],
  [(p) => p.e === 1, vies.respire(SX, SY, { ampl: 0.08, v: 2 })],
);
