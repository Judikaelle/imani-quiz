/* fa137025-c5e1-41bf-af69-e6226c3b31c1 — En 2018, Gérard Mourou partage le prix Nobel de physique avec Donna Strickland pour l'invention de quelle technique laser ? → L'amplification par dérive de fréquence. Une impulsion brève est étirée en un long train dont la fréquence glisse, ce train est amplifié, puis recomprimé en un pic unique, très haut, en rose. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "lasercpa";

const BASE = 126;
const gauss = (u: number) => Math.exp(-u * u);

/** Une impulsion courte : une enveloppe en cloche, une porteuse serrée. */
function impulsion(P: Pinceau, cx: number, sigma: number, ampl: number, onde: number, c: Couleur, r: number) {
  const pts: [number, number][] = [];
  for (let x = cx - 3.2 * sigma; x <= cx + 3.2 * sigma; x += 0.25) pts.push([x, BASE - ampl * gauss((x - cx) / sigma) * Math.sin((2 * Math.PI * (x - cx)) / onde + Math.PI / 2)]);
  P.trace(pts, { pas: 1, r, c, t0: 0, t1: 0.25 });
}

/** Un train étiré : enveloppe plate, et une onde qui se resserre de gauche à droite (la dérive de fréquence). */
function train(P: Pinceau, x0: number, x1: number, ampl: number, c: Couleur) {
  const pts: [number, number][] = [];
  let phase = 0;
  for (let x = x0; x <= x1; x += 0.25) {
    const u = (x - x0) / (x1 - x0);
    phase += (2 * Math.PI * 0.25) / (12 - 8 * u);
    const env = gauss(((u - 0.5) / 0.42) ** 3);
    pts.push([x, BASE - ampl * env * Math.sin(phase)]);
  }
  P.trace(pts, { pas: 1.1, r: 0.8, c, t0: 0, t1: 0.3 });
}

/** Une flèche discrète entre deux états. */
function fleche(P: Pinceau, x0: number, x1: number) {
  const y = BASE;
  P.ligne(x0, y, x1, y, { pas: 2.4, r: 0.6, c: "gris" });
  P.ligne(x1, y, x1 - 4, y - 3, { pas: 1.6, r: 0.6, c: "gris" });
  P.ligne(x1, y, x1 - 4, y + 3, { pas: 1.6, r: 0.6, c: "gris" });
}

export const dessin: Dessin = (P) => {
  // Le décor : l'axe du temps, et les trois passages.
  for (const [a, b] of [[18, 56], [80, 168], [190, 278], [298, 342]]) P.ligne(a, BASE, b, BASE, { pas: 3.4, r: 0.55, c: "pale" });
  fleche(P, 60, 78);
  fleche(P, 170, 188);
  fleche(P, 280, 296);
  // L'impulsion de départ : brève.
  P.etape("goutte");
  impulsion(P, 38, 6, 30, 4.2, "encre", 0.85);
  // Étirée dans le temps : plus longue, plus basse, sa fréquence glisse.
  P.etape("souffle");
  train(P, 84, 166, 11, "encre");
  // Amplifiée : la même, en bien plus haut — sans rien casser, puisqu'elle est étalée.
  P.etape("souffle");
  train(P, 194, 276, 44, "encre");
  // Recomprimée : un pic unique, bref et très haut.
  P.etape("carillon");
  impulsion(P, 320, 3.6, 90, 3.2, "rose", 0.95);
  P.texte(320, 20, "CPA", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Une lueur parcourt les trains étirés ; le pic recomprimé bat.
const pic: Vie = (p, _i, t) => [0, (p.y - BASE) * 0.05 * Math.max(0, Math.sin(t * 2.6)), 1, 1];
export const vie: Vie = vies.selon([(p) => p.c === "rose", pic], [(p) => p.c === "encre", vies.vague({ v: 70, ampl: 0.8, large: 70 })]);
