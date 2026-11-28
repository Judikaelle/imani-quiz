/* dfb9e3cd-bf54-4975-89f0-1465be5ad6ea — Quel pays a été le premier au monde à ouvrir le mariage civil aux couples de même sexe, en 2001 ? → Les Pays-Bas. Une horloge marque minuit passé de peu, et quatre paires d'alliances se posent une à une : les quatre couples mariés à Amsterdam le 1er avril 2001. */
import { anneau, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mariageamsterdam";

// L'horloge, en haut ; les quatre couples, en dessous.
const HX = 180, HY = 62, HR = 38;
const YA = 146, RA = 14, ECART = 9;
const COUPLES: [number, number][] = [62, 141, 220, 299].map((x): [number, number] => [x, YA]);

export const dessin: Dessin = (P) => {
  // Le décor : le cadran et ses douze repères.
  P.cercle(HX, HY, HR, { pas: 2.2, r: 0.7, c: "gris" });
  for (let h = 0; h < 12; h++) {
    const a = -Math.PI / 2 + (h * Math.PI) / 6;
    const [r0, r1] = h % 3 ? [HR - 6, HR - 3] : [HR - 9, HR - 3];
    P.ligne(HX + r0 * Math.cos(a), HY + r0 * Math.sin(a), HX + r1 * Math.cos(a), HY + r1 * Math.sin(a), { pas: 1.4, r: 0.6, c: "gris" });
  }
  // Minuit passé de peu : l'heure sur 12, les minutes deux crans plus loin.
  P.etape("goutte");
  const aH = -Math.PI / 2 + 0.02, aM = -Math.PI / 2 + (2 * Math.PI * 2) / 60;
  P.ligne(HX, HY, HX + 20 * Math.cos(aH), HY + 20 * Math.sin(aH), { pas: 1.2, r: 1.1, c: "indigo", t0: 0, t1: 0.1 });
  P.ligne(HX, HY, HX + 31 * Math.cos(aM), HY + 31 * Math.sin(aM), { pas: 1.2, r: 0.85, c: "indigo", t0: 0.1, t1: 0.2 });
  P.bille(HX, HY, 2.6, "indigo", 0);
  // Quatre couples, une paire d'alliances chacun ; le dernier en carillon.
  COUPLES.forEach(([x, y], k) => {
    const fin = k === 3;
    P.etape(fin ? "carillon" : "tic");
    for (const s of [-1, 1]) anneau(P, x + s * ECART, y, RA, RA, 3.2, "orange", { d: 1.05, r: 0.62 });
    if (fin) P.texte(180, 206, "Amsterdam, 1er avril 2001", { police: "sans", gras: true, taille: 16, c: "rose" });
  });
};

// Les alliances s'allument tour à tour, couple après couple ; l'horloge reste à minuit.
export const vie: Vie = vies.tour(COUPLES, { filtre: (p) => p.e >= 2, v: 1.6, ampl: 1.45 });
