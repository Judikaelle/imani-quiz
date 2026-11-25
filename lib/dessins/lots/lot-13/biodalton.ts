/* 864a9dee-f821-4411-81a7-79bed219d972 — Quel est le mode de transmission génétique du daltonisme rouge-vert, sa forme la plus courante ? → Récessif, lié au chromosome X. Le même gène atteint, en rose sur un chromosome X : la femme, qui a un second X intact, voit le rouge et le vert ; l'homme, qui n'a qu'un X face à son Y, voit le même disque tout en gris. */
import { distSeg, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "biodalton";

const YC = 104, H = 30, L = 13, E = 5.2;
const GENE = YC - 17;
const FEMME = { x: [62, 116], disque: 89 };
const HOMME = { x: [244, 298], disque: 271 };
const YD = 190, RD = 30;

/** Un chromosome X : deux bras qui se croisent ; le gène atteint en rose sur le bras gauche du haut. */
function chromosomeX(P: Pinceau, x: number, atteint: boolean) {
  const dedans = (px: number, py: number) =>
    distSeg(px, py, [x - L, YC - H], [x + L, YC + H]) <= E || distSeg(px, py, [x + L, YC - H], [x - L, YC + H]) <= E;
  forme(P, dedans, [x - L - E, YC - H - E, x + L + E, YC + H + E], (px, py) => (atteint && px < x && Math.abs(py - GENE) < 3.6 ? "rose" : "encre"), {
    d: 1.1,
    r: 0.75,
    fond: 0.35,
    e: 1.6,
  });
  if (atteint) P.semer((px, py) => px < x && Math.abs(py - GENE) < 3.6 && dedans(px, py), [x - L - E, GENE - 4, x, GENE + 4], { d: 0.85, r: 0.85, c: "rose", t0: 0.2, t1: 0.3 });
}

/** Le chromosome Y : plus court, sans le gène. */
function chromosomeY(P: Pinceau, x: number) {
  const yb = YC - 2;
  const dedans = (px: number, py: number) =>
    distSeg(px, py, [x - 11, YC - 22], [x, yb]) <= E || distSeg(px, py, [x + 11, YC - 22], [x, yb]) <= E || distSeg(px, py, [x, yb], [x, YC + 26]) <= E;
  forme(P, dedans, [x - 17, YC - 28, x + 17, YC + 32], "encre", { d: 1.1, r: 0.75, fond: 0.35, e: 1.6 });
}

/** Un disque de test : une tache rouge sur un fond vert — ou tout gris pour qui ne les distingue pas. */
function disque(P: Pinceau, cx: number, gris: boolean) {
  P.disque(cx, YD, RD, {
    d: 3.2,
    r: () => 1.1 + 0.9 * P.rng(),
    c: (x, y) => (gris ? "gris" : (x - cx) ** 2 + ((y - YD) * 1.1) ** 2 < 15 ** 2 ? "rouge" : "vert"),
    t: (x, y) => (0.3 * Math.hypot(x - cx, y - YD)) / RD,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : la frontière entre elle et lui.
  P.ligne(180, 30, 180, 220, { pas: 3.4, r: 0.6, c: "pale" });
  // Elle : un X intact, puis un X qui porte le gène.
  P.etape("goutte");
  chromosomeX(P, FEMME.x[0], false);
  P.etape("goutte");
  chromosomeX(P, FEMME.x[1], true);
  P.texte(FEMME.disque, 24, "XX", { police: "titre", taille: 20, c: "gris" });
  // L'X intact suffit : elle voit le rouge et le vert.
  P.etape("souffle");
  disque(P, FEMME.disque, false);
  // Lui : le même X, puis un Y qui ne le compense pas.
  P.etape("goutte");
  chromosomeX(P, HOMME.x[0], true);
  P.etape("goutte");
  chromosomeY(P, HOMME.x[1]);
  P.texte(HOMME.disque, 24, "XY", { police: "titre", taille: 20, c: "gris" });
  // Il voit le même disque, sans rouge ni vert.
  P.etape("carillon");
  disque(P, HOMME.disque, true);
};

// Le gène atteint palpite ; les deux disques tournent lentement.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, 0, 1 + 0.45 * Math.max(0, Math.sin(t * 2.4)), 1];
  if (p.y > YD - RD - 1) {
    const cx = p.x < 180 ? FEMME.disque : HOMME.disque;
    const a = 0.12 * t, dx = p.x - cx, dy = p.y - YD;
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }
  return [0, 0, 1, 1];
};
