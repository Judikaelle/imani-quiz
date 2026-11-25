/* ff6db08e-0233-43a0-8f7c-31e32da3228f — Le 6/8, une mesure composée, regroupe ses croches en groupes de combien ? → Groupes de trois. Une mesure de 6/8 : six croches tombent sur la portée, puis leurs ligatures les soudent en deux temps de trois croches, chaque premier temps en rose. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "musiquesixhuit";

// La portée : cinq lignes, de 14 en 14.
const L0 = 78, EC = 14;
const LIGNES = Array.from({ length: 5 }, (_, k) => L0 + k * EC);
// Les croches, toutes dans le deuxième interligne d'en bas (sous la ligne du milieu : hampe en haut).
const YN = L0 + 2.5 * EC;
const XS = [104, 138, 172, 222, 256, 290];
const RX = 7.2, RY = 5, INCL = -0.35;
const HAMPE = YN - 3.4 * EC;
const tete = (x: number) => (px: number, py: number) => {
  const [dx, dy] = [px - x, py - YN];
  const [u, v] = [dx * Math.cos(INCL) + dy * Math.sin(INCL), -dx * Math.sin(INCL) + dy * Math.cos(INCL)];
  return (u / RX) ** 2 + (v / RY) ** 2 <= 1;
};
const xHampe = (x: number) => x + RX - 0.8;

export const dessin: Dessin = (P) => {
  // Le décor : la portée et la barre de mesure.
  for (const y of LIGNES) P.ligne(24, y, 336, y, { pas: 3, r: 0.6, c: "pale" });
  P.ligne(320, LIGNES[0], 320, LIGNES[4], { pas: 3, r: 0.7, c: "pale" });
  // Le chiffrage : 6 sur 8.
  P.texte(52, L0 + EC + 1, "6", { police: "titre", taille: 32, c: "encre", gras: true });
  P.texte(52, L0 + 3 * EC + 1, "8", { police: "titre", taille: 32, c: "encre", gras: true });
  // Six croches tombent, une à une : tête pleine et hampe.
  XS.forEach((x, k) => {
    P.etape("tic");
    const c = k % 3 === 0 ? "rose" : "encre";
    P.semer(tete(x), [x - RX - 1, YN - RX, x + RX + 1, YN + RX], { d: 1, r: 0.75, c, t0: 0, t1: 0.08 });
    P.ligne(xHampe(x), YN - 2, xHampe(x), HAMPE, { pas: 1.8, r: 0.75, c, t0: 0.05, t1: 0.15 });
  });
  // Les ligatures soudent chaque temps : trois croches par temps.
  [0, 3].forEach((k, g) => {
    P.etape(g === 1 ? "carillon" : "goutte");
    P.semer(() => true, [xHampe(XS[k]), HAMPE, xHampe(XS[k + 2]), HAMPE + 5], { d: 1.1, r: 0.75, c: "encre", t: (x) => (0.25 * (x - XS[k])) / 70 });
    // L'arc du temps, sous les têtes.
    for (let j = 0; j <= 30; j++) {
      const u = j / 30;
      const x = XS[k] - 6 + (XS[k + 2] - XS[k] + 12) * u;
      P.point(x, YN + 26 + 9 * Math.sin(Math.PI * u), 0.8, "rose", 0.25 + 0.15 * u);
    }
    if (g === 1) P.texte(180, 210, "3 + 3", { police: "titre", taille: 26, c: "rose", gras: true });
  });
};

// TA-ta-ta, TA-ta-ta : les têtes s'allument tour à tour, plus fort sur chaque premier temps.
export const vie: Vie = (p, _i, t) => {
  if (Math.abs(p.y - YN) > RX + 1) return [0, 0, 1, 1];
  const k = XS.findIndex((x) => Math.abs(p.x - x) <= RX + 1.5);
  if (k < 0 || k !== Math.floor(t * 3) % 6) return [0, 0, 1, 1];
  return [0, 0, k % 3 === 0 ? 1.7 : 1.35, 1];
};
