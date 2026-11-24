/* adf46f16-fe98-45ab-8859-b2ea2397ee04 — Quel élément chimique a pour numéro atomique 1 ? → L'hydrogène. Quatre noyaux en ligne, leurs protons comptés (2, 6, 8 pour l'hélium, le carbone, l'oxygène) ; le dernier venu, le plus léger, n'en a qu'un : l'hydrogène. */
import { proche, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "hydrogeneun";

const Y = 116, B = 5.4, ECART = 6.9;
// Symbole, protons, neutrons (l'isotope le plus courant), x du noyau.
const NOYAUX = [
  { s: "H", p: 1, n: 0, x: 48 },
  { s: "He", p: 2, n: 2, x: 116 },
  { s: "C", p: 6, n: 6, x: 198 },
  { s: "O", p: 8, n: 8, x: 292 },
] as const;
const CENTRES = NOYAUX.map((k) => [k.x, Y]);

export const dessin: Dessin = (P) => {
  // Le décor : la ligne où les noyaux se rangent.
  P.ligne(20, 176, 340, 176, { pas: 3.4, r: 0.6, c: "pale" });
  // L'hélium, le carbone, l'oxygène ; l'hydrogène en dernier.
  [1, 2, 3, 0].forEach((k, rang) => {
    const { s, p, n, x } = NOYAUX[k];
    P.etape(rang === 3 ? "carillon" : "goutte");
    const N = p + n;
    for (let i = 0; i < N; i++) {
      const rr = N === 1 ? 0 : ECART * Math.sqrt(i + 0.5);
      const a = i * 2.39996;
      const proton = i % 2 === 0;
      P.bille(x + rr * Math.cos(a), Y + rr * Math.sin(a), B, proton ? (k === 0 ? "rose" : "encre") : "gris", 0.02 * i);
    }
    const c = k === 0 ? "rose" : "encre";
    P.texte(x, 62, String(p), { police: "titre", taille: k === 0 ? 34 : 24, c, gras: true });
    P.texte(x, 196, s, { police: "sans", taille: 17, c, gras: true });
  });
};

// Chaque noyau tourne doucement sur lui-même ; le proton de l'hydrogène bat.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "pale") return [0, 0, 1, 1];
  const k = proche(p.x, p.y, CENTRES);
  if (k === 0) {
    const s = 0.12 * Math.max(0, Math.sin(t * 2.6));
    return [(p.x - NOYAUX[0].x) * s, (p.y - Y) * s, 1, 1];
  }
  return [...tourne(p, NOYAUX[k].x, Y, 0.22 * Math.sin(t * 0.5 + k)), 1, 1];
};
