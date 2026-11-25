/* 073ff174-3576-46d0-8349-2fd3785a08e2 — Quelle est la différence entre un animal homéotherme et un animal poïkilotherme ? → L'homéotherme maintient une température interne constante ; le poïkilotherme dépend de la température du milieu extérieur. Une journée, de la nuit à la nuit : la température du lézard monte avec le jour, se tient en zigzag au milieu de la journée (soleil, ombre, soleil…), puis retombe ; celle du mammifère reste une ligne droite. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "thermelezard";

const X0 = 34, X1 = 326, YC = 82, YF = 178, BANDE = 214;
const xDe = (u: number) => X0 + (X1 - X0) * u;
// Le lézard : froid la nuit, il chauffe au matin, se tient en alternant soleil et ombre, puis refroidit.
const lisse = (u: number) => u * u * (3 - 2 * u);
const LEZARD = (u: number) => {
  if (u < 0.16) return YF;
  if (u < 0.36) return YF + (YC - YF) * lisse((u - 0.16) / 0.2);
  if (u < 0.66) {
    const v = (u - 0.36) / 0.3;
    return YC + 7 * Math.sin(v * Math.PI * 6) * Math.sin(v * Math.PI);
  }
  if (u < 0.86) return YC + (YF - YC) * lisse((u - 0.66) / 0.2);
  return YF;
};
const morceau = (u0: number, u1: number): [number, number][] =>
  Array.from({ length: 61 }, (_, k): [number, number] => {
    const u = u0 + ((u1 - u0) * k) / 60;
    return [xDe(u), LEZARD(u)];
  });
// La couleur du jour, de la nuit à la nuit.
const ciel = (x: number): Couleur => {
  const u = (x - X0) / (X1 - X0);
  return u < 0.14 || u > 0.88 ? "indigo" : u < 0.24 || u > 0.78 ? "orange" : "jaune";
};

export const dessin: Dessin = (P) => {
  // Le décor : le jour qui passe, en bande sous la courbe, et le soleil de midi.
  P.semer(() => true, [X0, BANDE - 4, X1, BANDE + 4], { d: 2.2, r: 0.6, c: ciel });
  P.bille(xDe(0.51), BANDE - 18, 5, "jaune", 0);
  // Le lézard se réchauffe avec le matin.
  P.etape("goutte");
  P.trace(morceau(0, 0.36), { pas: 2, r: 0.95, c: "vert", t0: 0, t1: 0.3 });
  P.texte(xDe(0.09), YF - 16, "lézard", { police: "sans", gras: true, taille: 14, c: "vert" });
  // Au milieu du jour, il se tient : soleil, ombre, soleil.
  P.etape("goutte");
  P.trace(morceau(0.36, 0.66), { pas: 1.8, r: 0.95, c: "vert", t0: 0, t1: 0.3 });
  // Le soir, il refroidit avec l'air.
  P.etape("goutte");
  P.trace(morceau(0.66, 1), { pas: 2, r: 0.95, c: "vert", t0: 0, t1: 0.3 });
  // Le mammifère : la même température, du matin au soir.
  P.etape("carillon");
  P.ligne(X0, YC, X1, YC, { pas: 2, r: 1.15, c: "rose", t0: 0, t1: 0.35 });
  P.texte(X0, YC - 16, "mammifère", { police: "sans", gras: true, taille: 14, c: "rose", aligne: "left" });
};

// Le temps passe le long de la courbe du lézard ; le soleil luit ; la ligne rose ne bouge pas.
export const vie: Vie = vies.selon(
  [(p) => p.c === "vert", vies.vague({ v: 70, ampl: 0.6, large: 120 })],
  [(p) => p.e === 0 && p.y < BANDE - 8, vies.respire(xDe(0.51), BANDE - 18, { ampl: 0.12, v: 2 })],
);
