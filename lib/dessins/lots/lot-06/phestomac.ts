/* 68156947-abdb-4c9c-87bc-fe6ba9746d94 — Quel est le pH moyen du suc gastrique, le liquide digestif sécrété par l'estomac ? → Environ 2. Une échelle de pH de 0 à 14 ; l'estomac, posé au-dessus, laisse tomber son suc sur le 2, tout près du bout acide. */
import { dist, distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "phestomac";
const X0 = 46, L = 19, YH = 170, YB = 188;
const xDe = (ph: number) => X0 + (ph + 0.5) * L;
const X2 = xDe(2);
// L'estomac : une poche en J, l'œsophage en haut, le pylore en bas à gauche.
const AXE: [number, number, number][] = [
  [66, 16, 4.5], [74, 34, 5], [90, 50, 16], [116, 72, 27], [110, 102, 22], [88, 116, 14], [68, 112, 7], [54, 102, 5],
];
// Le fond de l'estomac, qui bombe au-dessus de l'arrivée de l'œsophage.
const FUNDUS = [108, 46, 20] as const;
const dansEstomac = (x: number, y: number) => {
  if (dist(x, y, FUNDUS[0], FUNDUS[1]) <= FUNDUS[2]) return true;
  for (let k = 1; k < AXE.length; k++) {
    const [ax, ay, ar] = AXE[k - 1], [bx, by, br] = AXE[k];
    const dx = bx - ax, dy = by - ay;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    if (distSeg(x, y, [ax, ay], [bx, by]) <= ar + (br - ar) * u) return true;
  }
  return false;
};
const GOUTTE = [X2, 150] as const;
export const dessin: Dessin = (P) => {
  // Le décor : le cadre de l'échelle et ses repères.
  P.trace([[X0, YH], [X0 + 15 * L, YH], [X0 + 15 * L, YB], [X0, YB]], { ferme: true, pas: 3, r: 0.55, c: "pale" });
  P.texte(xDe(0), 202, "0", { police: "sans", gras: true, taille: 12, c: "gris" });
  P.texte(xDe(7), 202, "7", { police: "sans", gras: true, taille: 12, c: "gris" });
  P.texte(xDe(14), 202, "14", { police: "sans", gras: true, taille: 12, c: "gris" });
  P.texte(24, YH + 9, "pH", { police: "sans", gras: true, taille: 13, c: "gris" });
  // L'échelle : acide en rouge à gauche, basique en bleu à droite, neutre au milieu.
  P.etape("souffle");
  for (let ph = 0; ph < 15; ph++) {
    const f = Math.abs(ph - 7) / 7;
    P.semer(() => true, [X0 + ph * L + 1, YH + 1.5, X0 + (ph + 1) * L - 1, YB - 1.5], {
      d: 1.3 + 2.4 * (1 - f),
      r: 0.55 + 0.35 * f,
      c: ph < 7 ? "rouge" : ph > 7 ? "bleu" : "pale",
      t: () => 0.02 * ph + 0.03 * P.rng(),
    });
  }
  // L'estomac.
  P.etape("souffle");
  P.semer(dansEstomac, [40, 10, 150, 135], {
    d: 1.4,
    r: (x, y) => 0.55 + 0.45 * Math.min(1, dist(x, y, 100, 66) / 70),
    c: "rose",
    proba: (x, y) => (!dansEstomac(x + 2.6, y) || !dansEstomac(x - 2.6, y) || !dansEstomac(x, y + 2.6) || !dansEstomac(x, y - 2.6) ? 1 : 0.12 + Math.min(0.5, dist(x, y, 100, 66) / 140)),
    t: (_x, y) => (0.3 * y) / 140,
  });
  // Son suc tombe…
  P.etape("goutte");
  P.disque(GOUTTE[0], GOUTTE[1], 4.5, { d: 1, r: 0.6, c: "orange" });
  P.point(GOUTTE[0], GOUTTE[1] - 7, 1.2, "orange");
  P.point(GOUTTE[0], GOUTTE[1] - 11, 0.9, "orange");
  // …sur le 2.
  P.etape("carillon");
  P.trace([[X2 - 10.5, YH - 3], [X2 + 10.5, YH - 3], [X2 + 10.5, YB + 3], [X2 - 10.5, YB + 3]], { ferme: true, pas: 1.4, r: 0.85, c: "encre" });
  P.texte(X2, 220, "2", { police: "titre", taille: 30, c: "rose" });
};
// L'estomac brasse, la goutte tombe et retombe sur le 2.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") {
    const s = 0.025 * Math.sin(t * 1.6 - p.y * 0.04);
    return [(p.x - 100) * s, (p.y - 70) * s * 0.5, 1, 1];
  }
  if (p.c === "orange") {
    const u = (t * 0.7) % 1;
    return [0, -14 + 18 * u * u, 1, u > 0.85 ? (1 - u) / 0.15 : Math.min(1, u / 0.1)];
  }
  if (p.c === "encre" && p.e > 0) return [0, 0, 1 + 0.25 * Math.max(0, Math.sin(t * 2.6)), 1];
  return [0, 0, 1, 1];
};
