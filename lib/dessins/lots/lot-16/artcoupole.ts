/* 2bd7d3e8-c229-44e0-a065-eab4c86a1296 — Quel architecte florentin, ayant conçu la coupole de la cathédrale Santa Maria del Fiore sans échafaudage, est aussi considéré comme l'inventeur de la perspective linéaire ? → Filippo Brunelleschi. Sur son tambour, la coupole monte anneau après anneau, sans rien dessous, de 1420 jusqu'à l'anneau du sommet, en 1436. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "artcoupole";

// La coupole est en tiers-point : deux arcs de rayon 4/5 de la portée, qui se croisent au sommet.
const CX = 180, BASE = 150, A = 66, R = 0.8 * 2 * A;
const demiLargeur = (y: number) => {
  const h = BASE - y;
  return Math.max(0, Math.sqrt(Math.max(0, R * R - h * h)) - (R - A));
};
const SOMMET = 60;
const N = 8;
const NIVEAUX = Array.from({ length: N + 1 }, (_, k) => BASE - ((BASE - SOMMET) * k) / N);
// Le tambour, sous la coupole.
const TAMBOUR = { x0: CX - A - 6, x1: CX + A + 6, y0: BASE + 2, y1: 196 };

export const dessin: Dessin = (P) => {
  // Le décor : les toits de la cathédrale, bas et pâles, et le sol.
  P.ligne(20, 212, 340, 212, { pas: 3.4, r: 0.6, c: "pale" });
  P.trace([[30, 212], [30, 186], [96, 170], [264, 170], [330, 186], [330, 212]], { pas: 3, r: 0.6, c: "pale" });
  // Le tambour octogonal et ses oculi.
  P.etape("souffle");
  P.semer((x, y) => x >= TAMBOUR.x0 && x <= TAMBOUR.x1 && y >= TAMBOUR.y0 && y <= TAMBOUR.y1, [TAMBOUR.x0, TAMBOUR.y0, TAMBOUR.x1, TAMBOUR.y1], {
    d: 1.6,
    r: 0.65,
    c: "encre",
    proba: (x, y) => (Math.min(x - TAMBOUR.x0, TAMBOUR.x1 - x, y - TAMBOUR.y0, TAMBOUR.y1 - y) < 1.8 ? 1 : 0.08),
  });
  for (const x of [CX - 40, CX, CX + 40]) P.cercle(x, 174, 6.5, { pas: 1.3, r: 0.6, c: "encre" });
  for (const x of [CX - 22, CX + 22]) P.ligne(x, TAMBOUR.y0, x, TAMBOUR.y1, { pas: 2, r: 0.55, c: "encre" });
  // La coupole monte, un anneau de tuiles par étape, ses arêtes blanches comprises.
  for (let k = 0; k < N; k++) {
    const fin = k === N - 1;
    P.etape(fin ? "carillon" : "tic");
    const [bas, haut] = [NIVEAUX[k], NIVEAUX[k + 1] + (fin ? 0 : 1.6)];
    const c = fin ? "rose" : "orange";
    P.semer(
      (x, y) => y <= bas && y >= haut && Math.abs(x - CX) <= demiLargeur(y),
      [CX - A, haut, CX + A, bas],
      {
        d: fin ? 1.1 : 1.35,
        r: (x, y) => 0.55 + 0.25 * Math.min(1, (x - CX + demiLargeur(y)) / (2 * demiLargeur(y) + 1)),
        c,
        proba: (x, y) => {
          const w = demiLargeur(y);
          return fin || w - Math.abs(x - CX) < 2 || bas - y < 1.6 ? 1 : 0.3 + 0.3 * ((x - CX + w) / (2 * w + 1));
        },
        t0: 0,
        t1: 0.12,
      },
    );
    // Les arêtes de marbre, au milieu et aux deux tiers.
    for (const f of [0, -0.55, 0.55]) {
      const [xb, xh] = [CX + f * demiLargeur(bas), CX + f * demiLargeur(haut)];
      P.ligne(xb, bas, xh, haut, { pas: 1.4, r: 0.75, c: "encre", t0: 0.05, t1: 0.12 });
    }
    if (k === 0) P.texte(CX - A - 14, bas - 6, "1420", { aligne: "right", police: "titre", taille: 20, c: "encre" });
    if (fin) P.texte(CX + 40, SOMMET - 6, "1436", { aligne: "left", police: "titre", taille: 22, c: "rose" });
  }
};

// Une lueur monte la coupole, d'anneau en anneau, comme elle a été bâtie.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2 || p.c === "encre") return [0, 0, 1, 1];
  return [0, 0, p.e - 2 === Math.floor(t * 3) % N ? 1.45 : 1, 1];
};
