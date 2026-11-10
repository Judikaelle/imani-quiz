/**
 * Ce qui fait vivre les dessins des questions de démo, une fois posés
 * (lib/dessins/dessins.ts) — portés de la maquette « Le truc qui reste »
 * (27 octobre 2026). Un dessin sans vie à lui garde `respiration` : le léger
 * souffle que la maquette donnait à tous.
 */

import { dist, type Vie, type VieDeTexte } from "@/lib/dessins/pinceaux";

/** Le rang de la valeur de `xs` la plus proche de `x`. */
const plusProche = (x: number, xs: readonly number[]) => {
  let k = 0;
  for (let i = 1; i < xs.length; i++) if (Math.abs(x - xs[i]) < Math.abs(x - xs[k])) k = i;
  return k;
};

/** Le souffle d'un dessin qui n'a pas de geste à lui : ses points gonflent un peu, chacun à son temps. */
export const respiration: Vie = (_p, i, t) => [0, 0, 1 + 0.1 * Math.sin(t * 2 + i), 1];

export const VIES_DE_DEMO: Record<string, Vie> = {
  // Une lueur fait le tour de l'hexagone.
  hexagone(p, _i, t) {
    const a = Math.atan2(p.y - 120, p.x - 180) / (2 * Math.PI) + 0.5;
    let u = (a - t * 0.22) % 1;
    if (u < 0) u += 1;
    return [0, 0, 1 + 0.7 * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.003), 1];
  },
  // Le soleil levant monte un peu, et sa lumière bat.
  aurore(p, _i, t) {
    if (p.c === "encre") return [0, 0, 1, 1];
    const d = dist(p.x, p.y, 180, 156);
    return [0, -1.2 * Math.sin(t * 0.9), 1 + 0.22 * Math.sin(t * 2.2 - d / 9), 1];
  },
  // Le mercure respire dans son tube, le poids de l'air descend.
  barometre(p, _i, t) {
    if (p.c === "encre" && p.x > 168 && p.x < 192 && p.y < 206) return [0, ((204 - p.y) / 138) * 4 * Math.sin(t * 1.3), 1, 1];
    if (p.c === "encre") return [0, 0.7 * Math.sin(t * 2.4 + p.x * 0.09), 1, 1];
    if (p.c === "bleu") {
      const y0 = 70 + ((t * 60) % 125);
      return [0, 0, 1 + 0.9 * Math.exp(-((p.y - y0) ** 2) / 60), 1];
    }
    return [0, 0, 1, 1];
  },
  // Les billes de 1789 montent les marches.
  marches(p, _i, t) {
    const j = plusProche(p.x, [84, 148, 212, 276]);
    const rang = Math.round((186 - p.y) / 18);
    return [0, -4 * Math.max(0, Math.sin(t * 2.4 - j * 0.9 - rang * 0.3)) ** 4, 1, 1];
  },
  // La mâchoire claque.
  dents(p, _i, t) {
    const c = Math.max(0, Math.sin(t * 1.6)) ** 12;
    return [0, (p.y < 120 ? 1 : -1) * 3 * c, 1, 1];
  },
  // Les pièces tournent sur elles-mêmes.
  pieces(p, _i, t) {
    const xs = [66, 180, 294];
    const k = plusProche(p.x, xs);
    if (p.y > 150) return [0, 0, 1, 1];
    const tour = Math.cos(t * 1.25 + k * 1.1);
    return [(p.x - xs[k]) * (tour - 1), 0, 1, 0.55 + 0.45 * Math.abs(tour)];
  },
  // Une vague passe sur les os des mains et des pieds.
  os(p, _i, t) {
    if (p.c !== "rose") return [0, 0, 1, 1];
    return [0, 0, 1 + 0.4 * Math.max(0, Math.sin(t * 2.2 - (p.x + p.y * 1.4) * 0.025)) ** 3, 1];
  },
  // Les deux villes dérivent, la capitale bat entre elles.
  canberra(p, _i, t) {
    if (p.c === "rose") return [2.4 * Math.sin(t * 0.7), 1.4 * Math.cos(t * 0.9), 1, 1];
    if (p.c === "bleu") return [-2.4 * Math.sin(t * 0.7 + 1), -1.4 * Math.cos(t * 0.8), 1, 1];
    if (p.c === "encre") return [0, 0, 1 + 0.2 * Math.sin(t * 3.2), 1];
    return [0, 0, 1, 0.5 + 0.5 * Math.abs(Math.sin(t * 2 - p.x * 0.05))];
  },
};

export const VIES_TEXTE_DE_DEMO: Record<string, VieDeTexte> = {
  // Le symbole tourne avec sa pièce.
  pieces(tx, t) {
    if (tx.y > 130) return [0, 0, 1, 1];
    const s = Math.cos(t * 1.25 + plusProche(tx.x, [66, 180, 294]) * 1.1);
    return [0, 0, Math.sign(s || 1) * Math.max(0.05, Math.abs(s)), 1];
  },
  hexagone(_tx, t) {
    const s = 1 + 0.05 * Math.sin(t * 2.4);
    return [0, 0, s, s];
  },
};
