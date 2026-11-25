/* 9292e01d-5777-4ffe-b438-3f030fcde76e — Quelle structure de chanson, illustrée par « Over the Rainbow », fait entendre trois fois la même section, avec un pont avant la dernière ? → La structure AABA. Quatre sections de huit mesures posées l'une après l'autre — A, A, puis B surélevé en arche de pont, puis A —, qu'une accolade réunit au carillon : 32 mesures. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "aabachanson";

const LARG = 72, ECART = 8, X0 = 180 - (4 * LARG + 3 * ECART) / 2;
const HAUT = 120, BAS = 152, BOSSE = 30;
const SECTIONS = ["A", "A", "B", "A"].map((l, k) => ({ l, x0: X0 + k * (LARG + ECART), pont: l === "B" }));
// Le dessus et le dessous d'une section ; le pont se cambre en arche.
const levee = (s: (typeof SECTIONS)[number], x: number) => (s.pont ? BOSSE * Math.sin((Math.PI * (x - s.x0)) / LARG) : 0);
const dessus = (s: (typeof SECTIONS)[number], x: number) => HAUT - levee(s, x);
const dessous = (s: (typeof SECTIONS)[number], x: number) => BAS - levee(s, x);

export const dessin: Dessin = (P) => {
  // Le décor : la ligne du temps sous les quatre sections.
  P.ligne(X0 - 6, BAS + 4, X0 + 4 * LARG + 3 * ECART + 6, BAS + 4, { pas: 3.4, r: 0.6, c: "pale" });
  // Les quatre sections, l'une après l'autre : huit mesures chacune.
  SECTIONS.forEach((s, k) => {
    P.etape(k === 2 ? "souffle" : "goutte");
    const c: Couleur = s.pont ? "orange" : "bleu";
    const dedans = (x: number, y: number) => x >= s.x0 && x <= s.x0 + LARG && y >= dessus(s, x) && y <= dessous(s, x);
    P.semer(dedans, [s.x0, HAUT - BOSSE, s.x0 + LARG, BAS], {
      d: 1.6,
      r: 0.65,
      c,
      proba: (x, y) => (!dedans(x + 2.2, y) || !dedans(x - 2.2, y) || !dedans(x, y + 2.2) || !dedans(x, y - 2.2) ? 1 : 0.18),
      t: (x) => (0.3 * (x - s.x0)) / LARG,
    });
    // Sept barres de mesure à l'intérieur : huit mesures.
    for (let m = 1; m < 8; m++) {
      const x = s.x0 + (m * LARG) / 8;
      P.ligne(x, dessus(s, x) + 2, x, dessous(s, x) - 2, { pas: 2, r: 0.6, c, t0: (0.3 * m) / 8 });
    }
    const xm = s.x0 + LARG / 2;
    P.texte(xm, dessus(s, xm) - 17, s.l, { police: "titre", taille: 26, c: s.pont ? "orange" : "bleu", gras: true });
  });
  // Les quatre réunies : 4 × 8 mesures.
  P.etape("carillon");
  const [a, b, y] = [X0, X0 + 4 * LARG + 3 * ECART, BAS + 16];
  P.trace([[a, y - 6], [a, y], [b, y], [b, y - 6]], { pas: 1.8, r: 0.9, c: "rose", t0: 0, t1: 0.25 });
  P.ligne(180, y, 180, y + 6, { pas: 1.5, r: 0.9, c: "rose", t0: 0.25 });
  P.texte(180, y + 26, "32 mesures", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// On écoute la chanson : chaque section s'allume à son tour, A, A, B, A.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 1 || p.e > 4) return [0, 0, 1, 1];
  return [0, 0, p.e - 1 === Math.floor(t * 0.9) % 4 ? 1.45 : 1, 1];
};
