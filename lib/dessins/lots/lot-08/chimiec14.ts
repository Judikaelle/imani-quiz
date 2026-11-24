/* 4c4a17cc-33ee-4599-b715-6c64b0e02216 — Quelle est la demi-vie (période radioactive) du carbone-14, isotope utilisé pour la datation archéologique ? → Environ 5 730 ans. Sur une frise du temps, un échantillon de 64 atomes de carbone 14 en perd la moitié à chaque bond de 5 730 ans (64, 32, 16, 8, 4, 2, 1) : au bout de quelques dizaines de milliers d'années, il n'en reste presque plus. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimiec14";

const AXE = 172, X0 = 38, BOND = 47.3, CY = 116;
const RESTE = [64, 32, 16, 8, 4, 2, 1];
const cx = (k: number) => X0 + k * BOND;
// Les 64 places d'un échantillon, en tournesol : les premières au centre.
const PLACE = (k: number, j: number): [number, number] => {
  const rr = 2.75 * Math.sqrt(j + 0.5), a = j * 2.39996;
  return [cx(k) + rr * Math.cos(a), CY + rr * Math.sin(a)];
};

export const dessin: Dessin = (P) => {
  // Le décor : la frise du temps, et un trait à chaque bond.
  P.ligne(20, AXE, 340, AXE, { pas: 3.4, r: 0.6, c: "gris" });
  RESTE.forEach((_, k) => P.ligne(cx(k), CY + 26, cx(k), AXE + 5, { pas: 2.5, r: 0.6, c: k ? "pale" : "gris" }));
  // Un échantillon par bond : ce qui reste de carbone 14 en encre, ce qui a disparu en pâle.
  RESTE.forEach((n, k) => {
    P.etape(k === 0 ? "souffle" : "goutte");
    for (let j = 0; j < 64; j++) {
      const [x, y] = PLACE(k, j);
      if (j < n) P.point(x, y, 1.75, "encre", j * 0.004);
      else P.point(x, y, 0.9, "pale", 0.12);
    }
  });
  P.texte(cx(0), 80, "C-14", { police: "sans", gras: true, taille: 13, c: "encre" });
  // Le chiffre clé : la durée d'un bond, de la première marque à la deuxième.
  P.etape("carillon");
  P.trace([[cx(0), AXE + 9], [cx(0), AXE + 13], [cx(1), AXE + 13], [cx(1), AXE + 9]], { pas: 1.8, r: 0.9, c: "rose", t0: 0, t1: 0.25 });
  P.texte(cx(0) + 4, AXE + 34, "5 730 ans", { police: "sans", gras: true, taille: 18, c: "rose", aligne: "left" });
};

// Les atomes qui restent frémissent, un échantillon après l'autre, le long de la frise.
export const vie: Vie = vies.tour(RESTE.map((_, k) => [cx(k), CY]), { filtre: (p) => p.c === "encre" && p.y < AXE - 10, v: 1.6, ampl: 1.5 });
