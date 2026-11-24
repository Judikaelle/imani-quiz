/* b6e3e063-fcc3-4473-9573-8b88e7a1329d — Quel concept, désignant des atomes d'un même élément chimique de masses atomiques différentes, Frederick Soddy introduit-il, ce qui lui vaut le prix Nobel de chimie 1921 ? → Le concept d'isotope. Une seule case du tableau, celle du carbone, et trois noyaux qui en descendent : six protons roses dans chacun, et six, sept puis huit neutrons gris — des masses 12, 13 et 14. */
import { proche, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "isotopecarbone";

const Y = 142, B = 6.4, ECART = 7.9, PROTONS = 6;
// Le carbone 12, 13 et 14 : six protons chacun, et 6, 7, 8 neutrons.
const NOYAUX = [
  { x: 70, neutrons: 6 },
  { x: 180, neutrons: 7 },
  { x: 290, neutrons: 8 },
] as const;
const CENTRES = NOYAUX.map((k) => [k.x, Y]);
const CASE = { x0: 156, y0: 10, x1: 204, y1: 62 };

export const dessin: Dessin = (P) => {
  // Le décor : de la case du tableau, trois fils vers les trois noyaux — la même place.
  for (const { x } of NOYAUX) P.ligne(180, CASE.y1 + 3, x, Y - 36, { pas: 3.4, r: 0.6, c: "pale" });
  // La case du carbone : numéro atomique 6.
  P.etape("goutte");
  P.trace([[CASE.x0, CASE.y0], [CASE.x1, CASE.y0], [CASE.x1, CASE.y1], [CASE.x0, CASE.y1]], { ferme: true, pas: 2, r: 0.9, c: "encre", t0: 0, t1: 0.2 });
  P.texte(CASE.x0 + 8, CASE.y0 + 10, "6", { police: "sans", gras: true, taille: 12, c: "rose" });
  P.texte(180, 41, "C", { police: "titre", taille: 30, c: "encre" });
  // Trois noyaux : les protons (rangs pairs) en rose, toujours six ; les neutrons en gris.
  NOYAUX.forEach(({ x, neutrons }, k) => {
    P.etape(k === 2 ? "carillon" : "goutte");
    const N = PROTONS + neutrons;
    let p = 0;
    for (let i = 0; i < N; i++) {
      const rr = ECART * Math.sqrt(i + 0.5);
      const a = i * 2.39996;
      const proton = i % 2 === 0 && p < PROTONS;
      if (proton) p++;
      P.bille(x + rr * Math.cos(a), Y + rr * Math.sin(a), B, proton ? "rose" : "gris", 0.02 * i);
    }
    P.texte(x, 198, String(N), { police: "titre", taille: 22, c: "encre" });
    if (k === 2) P.texte(180, 226, "isotopes", { police: "sans", gras: true, taille: 16, c: "rose" });
  });
};

// Chaque noyau se balance doucement sur lui-même ; la case reste.
export const vie: Vie = (p, _i, t) => {
  if (p.y < 100) return [0, 0, 1, 1];
  const k = proche(p.x, p.y, CENTRES);
  return [...tourne(p, NOYAUX[k].x, Y, 0.25 * Math.sin(t * 0.6 + k * 2)), 1, 1];
};
