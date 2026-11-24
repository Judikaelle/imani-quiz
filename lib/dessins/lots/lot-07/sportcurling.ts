/* 9a16a7c6-e098-4a5d-bdec-ce59c6176892 — Quel sport d'hiver consiste à faire glisser des pierres de granit sur une piste de glace en direction d'une cible ? → Le curling. Vue de haut : la cible au bout de la piste, la pierre de granit qui glisse vers elle, puis les deux balais qui frottent la glace juste devant la pierre. */
import { anneau, aplat, dist, rect, sphere, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "sportcurling";
// La maison à l'échelle des règles (cercles de 12, 8 et 4 pieds, et le bouton) ; la pierre, elle, est grossie pour se lire.
const HX = 282, HY = 120, PIED = 10.2;
const PX = 128, PY = 121, PR = 16;
// Les deux balais : la brosse sur la glace devant la pierre, le manche vers la personne qui balaie.
const BALAIS: { b: [number, number]; m: [number, number] }[] = [
  { b: [170, 108], m: [142, 30] },
  { b: [192, 133], m: [166, 214] },
];
export const dessin: Dessin = (P) => {
  // Le décor : les bords de la piste, et sa ligne du milieu.
  for (const y of [26, 214]) P.ligne(12, y, 348, y, { pas: 3.2, r: 0.7, c: "pale" });
  P.ligne(12, HY, 348, HY, { pas: 5, r: 0.5, c: "pale" });
  // La cible : la maison.
  P.etape("souffle");
  anneau(P, HX, HY, 6 * PIED, 6 * PIED, 2 * PIED, "bleu", { d: 1.5, r: 0.7 });
  P.cercle(HX, HY, 4 * PIED, { pas: 2.6, r: 0.5, c: "gris" });
  anneau(P, HX, HY, 2 * PIED, 2 * PIED, 1.5 * PIED, "rouge", { d: 1.3, r: 0.7 });
  P.cercle(HX, HY, 0.5 * PIED, { pas: 2, r: 0.5, c: "gris" });
  // La pierre de granit, sa poignée, et la trace qu'elle laisse derrière elle.
  P.etape("goutte");
  for (let k = 0; k <= 30; k++) {
    const u = k / 30;
    P.point(18 + (PX - PR - 6 - 18) * u, PY + 9 * (1 - u) ** 2, 0.55, "gris", 0.2 * u);
  }
  sphere(P, PX, PY, PR, "gris", "encre", { d: 1.25 });
  P.cercle(PX, PY, PR, { pas: 1.6, r: 0.7, c: "encre" });
  P.ligne(PX - 10, PY, PX + 6, PY, { pas: 1.3, r: 1.2, c: "rouge" });
  P.disque(PX - 10, PY, 2.8, { d: 1, r: 0.7, c: "rouge" });
  // Les deux balais qui frottent la glace devant elle.
  P.etape("carillon");
  BALAIS.forEach(({ b: [bx, by], m: [mx, my] }, k) => {
    P.ligne(mx, my, bx, by, { pas: 2, r: 0.9, c: "encre", t0: 0.05 * k, t1: 0.05 * k + 0.15 });
    aplat(P, rect(bx - 4.5, by - 11, bx + 4.5, by + 11), "encre", { d: 1.1, r: 0.7, fond: 0.3, bord: 1.4, t0: 0.15, t1: 0.25 });
  });
};
// La pierre tourne sur elle-même en glissant ; les balais frottent la glace, vite, de part et d'autre.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2 && dist(p.x, p.y, PX, PY) <= PR + 1) return [...tourne(p, PX, PY, -0.6 * t), 1, 1];
  if (p.e === 3) {
    const k = p.y < HY ? 0 : 1, { m } = BALAIS[k];
    return [...tourne(p, m[0], m[1], 0.07 * Math.sin(t * 7 + k * Math.PI)), 1, 1];
  }
  return [0, 0, 1, 1];
};
