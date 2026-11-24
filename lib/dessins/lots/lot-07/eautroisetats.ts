/* 40966aab-61d2-479b-bf55-cd8206f759e6 — Quelle est la seule substance à exister naturellement dans les trois états de la matière (solide, liquide, gazeux) dans les conditions courantes à la surface de la Terre ? → L'eau. Un glaçon, une goutte, des volutes de vapeur, tous du même bleu : une seule substance, H₂O, sous ses trois états. */
import type { Pinceau } from "@/lib/dessins/planche";
import { aplat, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "eautroisetats";

const SOL = 190;
// Le glaçon, en perspective : face avant, dessus, côté.
const AVANT = [[30, 136], [86, 136], [86, SOL], [30, SOL]];
const DESSUS = [[30, 136], [50, 116], [106, 116], [86, 136]];
const COTE = [[86, 136], [106, 116], [106, 170], [86, SOL]];
// La goutte : un cercle posé au sol, et sa pointe en haut.
const GX = 180, GR = 36, GY = SOL - GR, POINTE = 72;
const GOUTTE: number[][] = (() => {
  const D = GY - POINTE, th = Math.acos(GR / D);
  const pts: number[][] = [[GX, POINTE]];
  for (let k = 0; k <= 40; k++) {
    const a = th + ((2 * Math.PI - 2 * th) * k) / 40; // angle depuis le haut, dans le sens des aiguilles
    pts.push([GX + GR * Math.sin(a), GY - GR * Math.cos(a)]);
  }
  return pts;
})();
// La vapeur : trois volutes qui montent.
const VOLUTES = [262, 294, 326];

function fleche(P: Pinceau, x: number) {
  P.ligne(x - 12, 164, x + 10, 164, { pas: 2.4, r: 0.9, c: "gris" });
  for (const s of [-1, 1]) P.ligne(x + 10, 164, x + 4, 164 + s * 5, { pas: 2, r: 0.9, c: "gris" });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(22, SOL + 4, 338, SOL + 4, { pas: 3.4, r: 0.6, c: "pale" });
  // Solide : le glaçon.
  P.etape("goutte");
  aplat(P, DESSUS, "bleu", { fond: 0.12, bord: 2.5, d: 1.6, r: 0.55 });
  aplat(P, AVANT, "bleu", { fond: 0.22, bord: 3.5 });
  aplat(P, COTE, "bleu", { fond: 0.5, bord: 3, r: 0.85 });
  // Ses arêtes, nettes : c'est un cube.
  for (const [a, b] of [[[30, 136], [86, 136]], [[86, 136], [86, SOL]], [[30, 136], [30, SOL]], [[30, 136], [50, 116]], [[50, 116], [106, 116]], [[106, 116], [86, 136]], [[106, 116], [106, 170]], [[106, 170], [86, SOL]]])
    P.ligne(a[0], a[1], b[0], b[1], { pas: 1.5, r: 0.8, c: "bleu" });
  // Liquide : la goutte.
  P.etape("goutte");
  fleche(P, 126);
  aplat(P, GOUTTE, "bleu", { fond: 0.45, bord: 5, r: (x, y) => 0.6 + 0.35 * Math.min(1, Math.hypot(x - (GX - 12), y - (GY - 10)) / 40) });
  P.disque(GX - 14, GY - 8, 6, { d: 1.6, r: 0.55, c: "pale" });
  // Gazeux : la vapeur ; et c'est toujours la même eau.
  P.etape("carillon");
  fleche(P, 236);
  VOLUTES.forEach((x0, k) => {
    for (let y = SOL - 8; y > 56 + k * 8; y -= 1.7) {
      const u = (SOL - 8 - y) / 124;
      P.point(x0 + 7 * Math.sin(y * 0.09 + k * 2), y, 1.15 - 0.6 * u, "bleu", 0.35 * u);
    }
  });
  P.texte(180, 220, "H₂O", { police: "titre", taille: 24, c: "rose" });
};

// La vapeur ondule en montant, la goutte tremble ; le glaçon ne bouge pas.
export const vie: Vie = vies.selon(
  [(p) => p.e === 3 && p.x > 245, (p, _i, t) => [2.2 * Math.sin(t * 1.6 - p.y * 0.04) * ((SOL - p.y) / 110), -1.5 * (0.5 + 0.5 * Math.sin(t * 0.8)) * ((SOL - p.y) / 110), 1, 1]],
  [(p) => p.e === 2 && p.x > 150, vies.respire(GX, SOL, { ampl: 0.03, v: 2.2 })],
);
