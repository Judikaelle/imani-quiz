/* 68b28d50-bd9e-44fe-abd2-54f19b71452b — Quel quarterback américain détient le record du plus grand nombre de victoires au Super Bowl, avec sept titres ? → Tom Brady. Sept bagues de champion, une par Super Bowl gagné : six avec les New England Patriots, puis une, à part, avec les Tampa Bay Buccaneers. */
import { aplat, dist, poly, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "sportbrady";

const CY = 128, RX = 14, RY = 17, EP = 4.6;
const BAGUES: [number, number][] = [...Array.from({ length: 6 }, (_, k): [number, number] => [36 + k * 38, CY]), [306, CY]];
const PIERRE = (x: number): [number, number] => [x, CY - RY - 4];

export const dessin: Dessin = (P) => {
  // Le décor : le présentoir sous les bagues.
  P.ligne(18, CY + RY + 12, 254, CY + RY + 12, { pas: 3.4, r: 0.6, c: "pale" });
  P.ligne(276, CY + RY + 12, 336, CY + RY + 12, { pas: 3.4, r: 0.6, c: "pale" });
  BAGUES.forEach(([x, y], k) => {
    P.etape(k === 6 ? "carillon" : "goutte");
    const [gx, gy] = PIERRE(x);
    // L'anneau d'or, ombré en bas à droite, et sa pierre aux couleurs de l'équipe.
    P.semer(
      (px, py) => {
        const q = ((px - x) / RX) ** 2 + ((py - y) / RY) ** 2;
        const k2 = (1 - EP / RX) ** 2;
        return q < 1 && q > k2 && dist(px, py, gx, gy) > 10;
      },
      [x - RX, y - RY, x + RX, y + RY],
      { d: 1.1, r: (px, py) => (px - x + py - y > 6 ? 0.8 : 0.6), c: (px, py) => (px - x + py - y > 6 ? "orange" : "jaune"), t0: 0, t1: 0.2 },
    );
    aplat(P, poly(8, gx, gy, 9, Math.PI / 8), k === 6 ? "rouge" : "bleu", { d: 1.15, r: 0.65, fond: 0.45, bord: 2.5, t0: 0.15, t1: 0.3 });
    if (k === 5) P.texte(131, CY + RY + 32, "Patriots", { police: "sans", gras: true, taille: 14, c: "bleu" });
    if (k === 6) {
      P.texte(306, CY + RY + 32, "Buccaneers", { police: "sans", gras: true, taille: 14, c: "rouge" });
      P.texte(180, 62, "7", { police: "titre", taille: 44, c: "encre" });
    }
  });
};

// Les pierres s'allument l'une après l'autre, de la première bague à la septième.
export const vie: Vie = vies.tour(BAGUES.map(([x]) => PIERRE(x)), { filtre: (p) => p.c === "bleu" || p.c === "rouge", v: 2.2, ampl: 1.5 });
