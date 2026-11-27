/* d1f2008a-7f70-4e59-8f14-338879b6fbd8 — Quel gaz, produit par fermentation, donne ses bulles au champagne et à la bière ? → Le dioxyde de carbone. Un verre de bière : des levures au fond, de chacune monte une file de bulles, et la mousse se forme en haut, où s'écrit CO₂. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimiebullesbiere";

// Le verre : un gobelet évasé, du fond (y 212) au bord (y 28).
const GX = 170, HAUT = 28, FOND = 212, SURFACE = 70;
const demi = (y: number) => 32 + (12 * (FOND - y)) / (FOND - HAUT);
const dansVerre = (x: number, y: number) => y >= HAUT && y <= FOND && Math.abs(x - GX) <= demi(y);
// Les levures, posées au fond ; les trois qui lâchent une file de bulles.
const LEVURES: [number, number][] = [[146, 203], [163, 205], [181, 202], [197, 204]];
const SOURCES = [0, 2, 3];
// Une file : des bulles qui grossissent et s'espacent en montant.
const file = (x0: number, k: number): [number, number, number][] =>
  Array.from({ length: 9 }, (_, j): [number, number, number] => {
    const u = j / 8;
    return [x0 + 2.2 * Math.sin(j * 1.3 + k), 192 - 116 * Math.pow(u, 0.85), 1.4 + 2.1 * u];
  });

export const dessin: Dessin = (P) => {
  // Le décor : le bord de la table.
  P.ligne(40, FOND + 4, 330, FOND + 4, { pas: 3.4, r: 0.6, c: "pale" });
  // Le verre, et la bière qui le remplit.
  P.etape("souffle");
  P.semer(dansVerre, [GX - 45, HAUT, GX + 45, FOND], {
    d: 1.5,
    r: 0.7,
    c: (x, y) => (y < SURFACE || Math.abs(x - GX) > demi(y) - 2.6 || y > FOND - 2.6 ? "encre" : "jaune"),
    proba: (x, y) => {
      const bord = Math.min(demi(y) - Math.abs(x - GX), FOND - y);
      if (bord < 2.6) return 1;
      return y < SURFACE ? 0 : 0.22;
    },
    t: (_x, y) => (0.4 * (FOND - y)) / (FOND - HAUT),
  });
  // Les levures, au fond.
  P.etape("goutte");
  LEVURES.forEach(([x, y], k) => {
    P.semer((px, py) => ((px - x) / 5) ** 2 + ((py - y) / 3.8) ** 2 <= 1, [x - 5, y - 4, x + 5, y + 4], { d: 0.9, r: 0.65, c: "orange", t0: 0.05 * k, t1: 0.05 * k + 0.05 });
    P.disque(x + 4.5, y - 3, 1.8, { d: 0.8, r: 0.55, c: "orange", t0: 0.05 * k + 0.05, t1: 0.05 * k + 0.08 });
  });
  P.texte(GX - 52, 196, "levures", { aligne: "right", police: "sans", gras: true, taille: 14, c: "orange" });
  // Une file de bulles par levure.
  SOURCES.forEach((s, k) => {
    P.etape("tic");
    for (const [x, y, r] of file(LEVURES[s][0], k)) P.cercle(x, y, r, { pas: 1.1, r: 0.65, c: "rose", t0: (192 - y) / 400 });
  });
  // La mousse : les bulles arrivées en haut. Le gaz, c'est le CO₂.
  P.etape("carillon");
  P.semer(
    (x, y) => y >= HAUT - 10 && y <= SURFACE && Math.abs(x - GX) <= demi(y) + (y < HAUT + 4 ? 3 : 0) && (y > HAUT + 2 || ((x - GX) / 46) ** 2 + ((y - HAUT - 2) / 12) ** 2 <= 1),
    [GX - 50, HAUT - 10, GX + 50, SURFACE],
    { d: 4.2, r: () => 1.2 + P.rng() * 1.4, c: () => (P.rng() < 0.88 ? "pale" : "rose"), t0: 0, t1: 0.3 },
  );
  P.texte(GX + 92, 56, "CO₂", { police: "titre", taille: 34, c: "rose", gras: true });
};

// Les bulles montent : une onde de grossissement remonte chaque file, décalée de l'une à l'autre ; la mousse respire à peine.
export const vie: Vie = (p, _i, t) => {
  if (p.e >= 3 && p.e <= 5) {
    const tete = FOND - ((t * 70 + (p.e - 3) * 45) % 170);
    const u = p.y - tete;
    return [0, 0, 1 + 0.9 * Math.exp(-(u * u) / 120), 1];
  }
  if (p.e === 6) return [0, -0.8 * Math.sin(t * 1.4), 1, 1];
  return [0, 0, 1, 1];
};
