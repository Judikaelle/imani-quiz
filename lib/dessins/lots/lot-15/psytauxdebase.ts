/* bf43c957-d5d7-45a9-b497-7349e4ff1f23 — Comment appelle-t-on l'erreur de raisonnement qui consiste à ignorer la fréquence générale d'un phénomène dans la population pour se focaliser sur un cas particulier, comme le résultat d'un test médical ? → La négligence du taux de base. Cent carrés de cent personnes : un seul malade, en rose, puis un faux positif s'allume dans chacun des cent carrés — le vrai positif est noyé. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "psytauxdebase";

// Cent carrés de cent personnes : dix mille en tout.
const X0 = 26, Y0 = 32, PAS = 18, COTE = 14;
const CARRES: [number, number][] = Array.from({ length: 100 }, (_, k): [number, number] => [X0 + (k % 10) * PAS, Y0 + Math.floor(k / 10) * PAS]);
// Le seul malade, dans le carré de droite de la troisième rangée.
const MALADE: [number, number] = [X0 + 9 * PAS + 4, Y0 + 2 * PAS + 4];

export const dessin: Dessin = (P) => {
  // Le décor : les cent carrés.
  for (const [x, y] of CARRES) P.trace(rect(x, y, x + COTE, y + COTE), { ferme: true, pas: 2.3, r: 0.5, c: "gris", t0: 0, t1: 0.08 });
  // Une personne malade sur dix mille.
  P.etape("goutte");
  P.bille(MALADE[0], MALADE[1], 3.4, "rose", 0);
  P.cercle(MALADE[0], MALADE[1], 6.5, { pas: 1.6, r: 0.75, c: "rose", t0: 0.05, t1: 0.25 });
  P.texte(X0 + 10 * PAS + 6, MALADE[1], "1 sur 10 000", { aligne: "left", police: "sans", gras: true, taille: 14, c: "rose" });
  // Un faux positif dans chaque carré : un sur cent des gens sains.
  CARRES.forEach(([x, y], k) => {
    P.etape(k === 99 ? "carillon" : "tic");
    let fx = 0, fy = 0;
    do {
      fx = x + 3.5 + P.rng() * (COTE - 7);
      fy = y + 3.5 + P.rng() * (COTE - 7);
    } while (Math.hypot(fx - MALADE[0], fy - MALADE[1]) < 8.5);
    P.bille(fx, fy, 2.1, "orange", 0);
    if (k === 99) P.texte(X0 + 10 * PAS + 6, Y0 + 7 * PAS + 7, "faux positifs", { aligne: "left", police: "sans", gras: true, taille: 14, c: "orange" });
  });
};

// Les faux positifs clignotent chacun à son heure ; le seul vrai bat doucement au milieu d'eux.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 2.2)), 1];
  if (p.c === "orange") return [0, 0, 1 + 0.4 * Math.max(0, Math.sin(t * 1.3 + p.e * 2.399)), 1];
  return [0, 0, 1, 1];
};
