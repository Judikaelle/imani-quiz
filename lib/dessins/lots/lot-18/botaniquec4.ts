/* a655d490-80e2-4073-ab75-e876a8bb1e1c — Pourquoi les plantes en C4 (maïs, canne à sucre, sorgho) sont-elles avantagées par rapport aux plantes en C3 en climat chaud et sec ? → Elles peuvent fermer davantage leurs stomates, et perdent donc moins d'eau. Deux stomates au soleil : celui de la plante en C3, grand ouvert, laisse filer six gouttes ; celui de la plante en C4, à demi fermé, n'en perd que deux. */
import { forme, proche, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "botaniquec4";

const Y = 164;
const C3 = { x: 96, pore: 10 }, C4 = { x: 264, pore: 2.6 };
// Les gouttes qui s'échappent : six au-dessus du C3, deux au-dessus du C4.
const GOUTTES_C3: [number, number][] = [[86, 104], [108, 96], [92, 78], [114, 66], [84, 50], [106, 36]];
const GOUTTES_C4: [number, number][] = [[258, 100], [272, 76]];
const GOUTTES = [...GOUTTES_C3, ...GOUTTES_C4];

/** Un stomate vu d'en haut : deux cellules de garde en haricot autour de l'ostiole. */
function stomate(P: Pinceau, cx: number, pore: number, c: Couleur) {
  const dehors = (x: number, y: number) => ((x - cx) / 30) ** 2 + ((y - Y) / 40) ** 2 <= 1;
  const ostiole = (x: number, y: number) => ((x - cx) / pore) ** 2 + ((y - Y) / 27) ** 2 <= 1;
  forme(P, (x, y) => dehors(x, y) && !ostiole(x, y) && !(Math.abs(x - cx) < 0.9 && Math.abs(y - Y) > 25), [cx - 30, Y - 40, cx + 30, Y + 40], c, { d: 1.3, r: 0.7, fond: 0.35, e: 1.6 });
  // L'ostiole, sombre.
  P.semer(ostiole, [cx - pore, Y - 27, cx + pore, Y + 27], { d: 1.6, r: 0.55, c: "encre", proba: () => 0.5 });
  P.trace(Array.from({ length: 41 }, (_, k): [number, number] => { const a = (k * Math.PI) / 20; return [cx + pore * Math.cos(a), Y + 27 * Math.sin(a)]; }), { pas: 1.1, r: 0.75, c: "encre" });
}

function goutte(P: Pinceau, x: number, y: number, dt: number) {
  P.semer((px, py) => Math.hypot(px - x, py - y) <= 4 || (py < y && py > y - 10 && Math.abs(px - x) < 4 * (1 - (y - py) / 10)), [x - 5, y - 11, x + 5, y + 5], {
    d: 0.95,
    r: 0.62,
    c: "bleu",
    t: () => dt,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : le soleil, entre les deux.
  P.disque(180, 40, 12, { d: 1.6, r: 0.7, c: "jaune" });
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5;
    P.ligne(180 + 17 * Math.cos(a), 40 + 17 * Math.sin(a), 180 + 25 * Math.cos(a), 40 + 25 * Math.sin(a), { pas: 2.2, r: 0.6, c: "jaune" });
  }
  // La plante en C3 : stomate grand ouvert.
  P.etape("souffle");
  stomate(P, C3.x, C3.pore, "vert");
  P.texte(C3.x, Y + 56, "C3", { police: "titre", taille: 22, c: "encre" });
  // Six gouttes s'en échappent.
  GOUTTES_C3.forEach(([x, y]) => {
    P.etape("tic");
    goutte(P, x, y, 0);
  });
  // La réponse : la plante en C4, stomate à demi fermé, deux gouttes seulement.
  P.etape("carillon");
  stomate(P, C4.x, C4.pore, "vert");
  GOUTTES_C4.forEach(([x, y], k) => goutte(P, x, y, 0.15 + 0.1 * k));
  P.texte(C4.x, Y + 56, "C4", { police: "titre", taille: 22, c: "rose" });
};

// Les gouttes montent et redescendent, chacune à son rythme.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  const k = proche(p.x, p.y, GOUTTES);
  return [0, -2.4 * (1 - Math.cos(t * 1.5 + k * 1.3)), 1, 1];
};
