/* 1ee85901-cbb0-4398-af30-312649be4d5e — Quelle phytohormone gazeuse déclenche la maturation des fruits dits « climactériques » comme la banane ou l'avocat ? → L'éthylène. Une banane mûre, tachetée, laisse filer son gaz vers un avocat dur posé à côté, qui passe du vert clair au sombre. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "bioethylene";

const TABLE = 190;
// La banane : un croissant posé sur la table, épais au milieu, effilé aux deux bouts.
const BC = [104, 96], BR = 80, A0 = (36 * Math.PI) / 180, A1 = (144 * Math.PI) / 180;
const banane = (x: number, y: number) => {
  const a = Math.atan2(y - BC[1], x - BC[0]);
  const s = (a - A0) / (A1 - A0);
  if (s < 0 || s > 1) return false;
  return Math.abs(Math.hypot(x - BC[0], y - BC[1]) - BR) < 14 * Math.sin(Math.PI * s) ** 0.5;
};
const surBanane = (s: number, h = 0): [number, number] => {
  const a = A0 + (A1 - A0) * s;
  return [BC[0] + (BR + h) * Math.cos(a), BC[1] + (BR + h) * Math.sin(a)];
};
// L'avocat : un œuf, plus large en bas.
const AX = 274, AY = 146, ARX = 31, ARY = 42;
const avocat = (x: number, y: number) => {
  const u = (y - AY) / ARY;
  if (Math.abs(u) > 1) return false;
  return Math.abs(x - AX) < ARX * Math.sqrt(1 - u * u) * (1 + 0.2 * u);
};
const BOITE_AVOCAT = [AX - ARX * 1.25, AY - ARY, AX + ARX * 1.25, AY + ARY] as const;
// Le gaz : trois traînées qui partent du dos de la banane et retombent sur l'avocat.
const TRAINEES = [
  { de: surBanane(0.35, -18), haut: 70, vers: [240, 120] },
  { de: surBanane(0.5, -18), haut: 88, vers: [242, 142] },
  { de: surBanane(0.65, -18), haut: 106, vers: [244, 164] },
];

export const dessin: Dessin = (P) => {
  // Le décor : la table.
  P.ligne(24, TABLE + 3, 336, TABLE + 3, { pas: 3.4, r: 0.6, c: "pale" });
  // La banane mûre, tachetée, et sa queue.
  P.etape("souffle");
  forme(P, banane, [30, 110, 180, 190], (x, y) => (Math.hypot(x - BC[0], y - BC[1]) > BR + 7 ? "orange" : "jaune"), { d: 1.5, r: 0.75, fond: 0.4 });
  for (const s of [0.28, 0.42, 0.5, 0.63, 0.74]) {
    const [x, y] = surBanane(s, 1 + 6 * (P.rng() - 0.5));
    P.disque(x, y, 2.2, { d: 1, r: 0.6, c: "encre" });
  }
  P.trace([surBanane(-0.01), surBanane(-0.06, 1), surBanane(-0.1, 4)], { pas: 1.3, r: 1.1, c: "encre" });
  P.disque(...surBanane(1.01), 2, { d: 1, r: 0.8, c: "encre" });
  // L'avocat, encore dur et vert clair.
  P.etape("goutte");
  forme(P, avocat, BOITE_AVOCAT, "vert", { d: 1.6, r: 0.7, fond: 0.2 });
  P.ligne(AX, AY - ARY, AX + 2, AY - ARY - 6, { pas: 1.4, r: 1, c: "encre" });
  // Le gaz qui file de l'une à l'autre.
  P.etape("souffle");
  TRAINEES.forEach(({ de, haut, vers }, k) => {
    for (let j = 1; j < 22; j++) {
      const u = j / 22, v = 1 - u;
      const x = v * v * de[0] + 2 * u * v * 180 + u * u * vers[0];
      const y = v * v * de[1] + 2 * u * v * haut + u * u * vers[1];
      P.point(x + 3 * (P.rng() - 0.5), y + 3 * (P.rng() - 0.5), 1.25 - 0.4 * u, "gris", 0.05 * k + 0.35 * u);
    }
  });
  // L'avocat mûrit : il s'assombrit. C'est l'éthylène.
  P.etape("carillon");
  P.semer(avocat, BOITE_AVOCAT, { d: 1.9, r: (x, y) => 0.65 + 0.3 * Math.min(1, Math.hypot(x - (AX - 12), y - (AY - 18)) / 50), c: "encre", proba: () => 0.45, t: (_x, y) => (0.35 * (y - AY + ARY)) / (2 * ARY) });
  P.texte(180, 50, "éthylène", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Le gaz file vers l'avocat : une vague parcourt les traînées.
export const vie: Vie = vies.vague({ filtre: (p) => p.e === 3, v: 70, ampl: 0.9, large: 220 });
