/* 2b94cee6-ab1c-43bb-b2cf-af2f15f6045d — Quelle théorie explique que les mitochondries et les chloroplastes descendraient de bactéries englobées par une cellule ancestrale il y a plus d'un milliard d'années ? → La théorie endosymbiotique. Une bactérie, avec son anneau d'ADN, entre dans une grande cellule à noyau et y vit désormais en mitochondrie, son ADN à elle toujours dedans, à part de celui du noyau. */
import { distSeg, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "bioendosymbiose";

// La cellule hôte, son noyau ; la bactérie dehors, puis dedans.
const CX = 215, CY = 122, RX = 115, RY = 94;
const NOYAU: [number, number, number] = [276, 98, 30];
const DEHORS: [number, number, number] = [50, 118, 1.15];
const DEDANS: [number, number, number] = [188, 140, 1.6];
const dansCellule = (x: number, y: number) => ((x - CX) / RX) ** 2 + ((y - CY) / RY) ** 2 <= 1;
const ellipse = (cx: number, cy: number, rx: number, ry: number, n = 120) =>
  Array.from({ length: n }, (_, k): [number, number] => [cx + rx * Math.cos((2 * Math.PI * k) / n), cy + ry * Math.sin((2 * Math.PI * k) / n)]);

/** Une bactérie en bâtonnet, avec son anneau d'ADN ; plissée de crêtes quand elle est devenue mitochondrie. */
function bacterie(P: Pinceau, [x, y, s]: [number, number, number], c: Couleur, cretes: boolean) {
  const [a, b, w] = [[x - 16 * s, y], [x + 16 * s, y], 10 * s];
  P.semer((px, py) => distSeg(px, py, a, b) <= w, [x - 27 * s, y - w, x + 27 * s, y + w], {
    d: 1.1,
    r: 0.75,
    c,
    proba: (px, py) => (distSeg(px, py, a, b) > w - 2.4 ? 1 : 0.14),
    t0: 0,
    t1: 0.15,
  });
  // Les crêtes : des replis de sa membrane, un en haut, un en bas.
  if (cretes)
    for (let k = 0; k < 4; k++) {
      const [fx, sg] = [x - 19 * s + k * 7.5 * s, k % 2 ? 1 : -1];
      P.ligne(fx, y + sg * (w - 1), fx, y - sg * 2 * s, { pas: 1.1, r: 0.75, c, t0: 0.1, t1: 0.2 });
    }
  // Son anneau d'ADN, à elle.
  P.trace(ellipse(x + (cretes ? 13 : 0) * s, y, 5 * s, 3.6 * s, 26), { ferme: true, pas: 1, r: 0.65, c, t0: 0.15, t1: 0.3 });
}

export const dessin: Dessin = (P) => {
  // La cellule hôte : sa membrane, son cytoplasme clairsemé.
  P.etape("souffle");
  P.trace(ellipse(CX, CY, RX, RY), { ferme: true, pas: 1.5, r: 0.95, c: "encre", t0: 0, t1: 0.3 });
  P.trace(ellipse(CX, CY, RX - 3.5, RY - 3.5), { ferme: true, pas: 2.4, r: 0.6, c: "encre", t0: 0, t1: 0.3 });
  P.semer(dansCellule, [CX - RX, CY - RY, CX + RX, CY + RY], { d: 7, r: 0.5, c: "pale", proba: () => 0.55 });
  // Son noyau, et l'ADN qu'il garde.
  P.etape("goutte");
  const [nx, ny, nr] = NOYAU;
  P.cercle(nx, ny, nr, { pas: 1.6, r: 0.8, c: "indigo" });
  for (let k = 0; k < 4; k++) {
    const y0 = ny - 15 + k * 10, ph = P.rng() * 6;
    P.trace(Array.from({ length: 14 }, (_, j): [number, number] => [nx - 18 + j * 2.8, y0 + 3 * Math.sin(ph + j * 1.1)]), { pas: 1.3, r: 0.6, c: "indigo" });
  }
  // La bactérie, libre, dehors.
  P.etape("goutte");
  bacterie(P, DEHORS, "gris", false);
  P.texte(DEHORS[0], 148, "bactérie", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Avalée…
  P.etape("goutte");
  const chemin: [number, number][] = Array.from({ length: 21 }, (_, k) => [90 + 46 * (k / 20), 116 + 22 * (k / 20) ** 2]);
  P.trace(chemin, { pas: 3, r: 0.85, c: "gris", t0: 0, t1: 0.25 });
  const a = Math.atan2(44, 46);
  for (const s of [-1, 1]) P.ligne(136, 138, 136 - 8 * Math.cos(a + s * 0.5), 138 - 8 * Math.sin(a + s * 0.5), { pas: 1.8, r: 0.85, c: "gris" });
  // …elle vit dedans : la mitochondrie, et son ADN à part de celui du noyau.
  P.etape("carillon");
  bacterie(P, DEDANS, "rose", true);
  P.texte(DEDANS[0], 178, "mitochondrie", { police: "sans", gras: true, taille: 14, c: "rose" });
};

// La mitochondrie se balance doucement dans la cellule, qui respire.
export const vie: Vie = vies.selon(
  [(p) => p.e === 5, vies.balance(DEDANS[0], DEDANS[1], { ampl: 0.12, v: 1.1 })],
  [(p) => p.e === 3, vies.flotte({ ampl: 1.6, v: 1.8, onde: 0 })],
  [(p) => p.e === 1, vies.respire(CX, CY, { ampl: 0.012, v: 1.3 })],
);
