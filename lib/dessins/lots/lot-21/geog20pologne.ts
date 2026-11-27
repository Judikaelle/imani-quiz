/* 2fbb6f9b-2d46-4a2f-b494-9980a4324d35 — Lequel de ces pays n'est pas membre du G20 ? → Pologne. La table du G20 : dix-neuf places d'États, puis celle de l'Union européenne et celle de l'Union africaine ; la Pologne reste hors de la table, représentée par le drapeau européen. */
import { aplat, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "geog20pologne";

// La table, et ses vingt et une places : 0 est l'Union européenne, 1 l'Union africaine, 2 à 20 les dix-neuf États.
const CX = 140, CY = 122;
const PLACES: [number, number][] = Array.from({ length: 21 }, (_, k): [number, number] => {
  const a = (2 * Math.PI * k) / 21;
  return [CX + 104 * Math.cos(a), CY + 84 * Math.sin(a)];
});
const ETATS = PLACES.slice(2);
if (ETATS.length !== 19) throw new Error("geog20pologne : il faut dix-neuf États");
const [UE, UA] = PLACES;
// Le drapeau polonais, hors de la table : 5 × 8, blanc sur rouge.
const PL = { x: 288, y: 108, l: 44, h: 27.5 };

/** Le drapeau européen, 2 × 3 : douze étoiles d'or en cercle, d'un rayon d'un tiers de la hauteur. */
function drapeauUE(P: Pinceau, cx: number, cy: number, h: number) {
  const l = 1.5 * h;
  const etoiles = Array.from({ length: 12 }, (_, k): [number, number] => [cx + (h / 3) * Math.cos((Math.PI * k) / 6), cy + (h / 3) * Math.sin((Math.PI * k) / 6)]);
  // Le fond bleu laisse un jour autour de chaque étoile.
  P.semer((x, y) => Math.abs(x - cx) <= l / 2 && Math.abs(y - cy) <= h / 2 && etoiles.every(([a, b]) => Math.hypot(x - a, y - b) > 2.6), [cx - l / 2, cy - h / 2, cx + l / 2, cy + h / 2], {
    d: 1.2,
    r: 0.7,
    c: "bleu",
    t0: 0,
    t1: 0.1,
  });
  etoiles.forEach(([x, y], k) => P.point(x, y, 1.6, "jaune", 0.1 + k * 0.01));
}

export const dessin: Dessin = (P) => {
  // Le décor : la table ronde.
  P.trace(Array.from({ length: 60 }, (_, k): [number, number] => [CX + 74 * Math.cos((k * Math.PI) / 30), CY + 56 * Math.sin((k * Math.PI) / 30)]), { ferme: true, pas: 3, r: 0.7, c: "gris" });
  // Les dix-neuf États, un par un.
  ETATS.forEach(([x, y], k) => {
    P.etape("tic");
    P.bille(x, y, 6.5, "encre", 0);
    if (k === 18) P.texte(CX, CY + 2, "19", { police: "titre", taille: 40, c: "gris" });
  });
  // L'Union européenne, à sa propre place.
  P.etape("goutte");
  drapeauUE(P, UE[0], UE[1], 22);
  // L'Union africaine, depuis 2023.
  P.etape("goutte");
  P.bille(UA[0], UA[1], 6.5, "vert", 0);
  P.texte(UA[0] + 16, UA[1] + 6, "UA", { police: "sans", gras: true, taille: 11, c: "vert" });
  // La Pologne n'a pas de siège : l'Union européenne la représente.
  P.etape("carillon");
  P.ligne(PL.x - 2, PL.y - 6, PL.x - 2, PL.y + PL.h + 12, { pas: 1.6, r: 0.8, c: "encre" });
  P.trace(rect(PL.x, PL.y, PL.x + PL.l, PL.y + PL.h), { ferme: true, pas: 1.5, r: 0.6, c: "gris", t0: 0, t1: 0.1 });
  P.semer(() => true, [PL.x + 1, PL.y + 1, PL.x + PL.l - 1, PL.y + PL.h / 2], { d: 3.2, r: 0.45, c: "pale" });
  aplat(P, rect(PL.x, PL.y + PL.h / 2, PL.x + PL.l, PL.y + PL.h), "rouge", { d: 1.1, r: 0.7, fond: 0.6, bord: 2 });
  for (let x = UE[0] + 19; x < PL.x - 6; x += 3) P.point(x, UE[1] + (PL.y + PL.h / 2 - UE[1]) * ((x - UE[0] - 19) / (PL.x - 6 - UE[0] - 19)), 0.7, "rose", 0.2);
  P.texte(PL.x + PL.l / 2 - 2, PL.y + PL.h + 36, "Pologne", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Les places des États s'allument tour à tour ; le drapeau polonais flotte, immobile contre sa hampe.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rouge" || p.c === "pale" || (p.c === "gris" && p.e > 0), (p, _i, t) => [0, 1.6 * ((p.x - PL.x) / PL.l) * Math.sin(t * 2.6 - (p.x - PL.x) * 0.16), 1, 1]],
  [(p) => p.c === "encre" && p.x < PL.x - 6, vies.tour(ETATS, { v: 4, ampl: 1.3 })],
);
