/* 305bdd46-0414-472d-b132-d55c4e4aabae — Combien de paires de glandes salivaires principales possède l'être humain ? → 3 (parotides, submandibulaires, sublinguales). Un visage de face où s'allument, paire par paire, les parotides devant les oreilles (les plus grosses), les submandibulaires sous la mâchoire, puis les sublinguales sous la langue. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "biosalivaires";

// Le visage, de face : le haut du crâne en Y0, le menton en Y1.
const X = 150, Y0 = 22, Y1 = 206;
const demiLargeur = (y: number) => {
  if (y <= 110) return 64 * Math.sqrt(Math.max(0, 1 - ((y - 110) / (110 - Y0)) ** 2));
  if (y <= 150) return 64 - (y - 110) * 0.08;
  return Math.max(0, 60.8 - (y - 150) * 0.62 - ((y - 150) / (Y1 - 150)) ** 6 * 26);
};
// Les trois paires, de la plus grosse à la plus petite : [écart au milieu, y, demi-axes].
const PAIRES: [number, number, number, number][] = [
  [58, 130, 7.5, 22],
  [36, 186, 10, 6.5],
  [12, 176, 7, 3.6],
];
const glande = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

export const dessin: Dessin = (P) => {
  // Le décor : le cou et les épaules.
  for (const s of [-1, 1]) P.trace([[X + s * 30, 198], [X + s * 32, 222], [X + s * 70, 232], [X + s * 104, 238]], { pas: 3, r: 0.6, c: "pale" });
  // Le visage.
  P.etape("souffle");
  const contour: [number, number][] = [];
  for (let y = Y0; y <= Y1; y += 2) contour.push([X - demiLargeur(y), y]);
  for (let y = Y1; y >= Y0; y -= 2) contour.push([X + demiLargeur(y), y]);
  P.trace(contour, { ferme: true, pas: 2, r: 0.9, c: "encre", t0: 0, t1: 0.3 });
  for (const s of [-1, 1]) {
    // L'oreille, et l'œil.
    P.trace(Array.from({ length: 13 }, (_, k): [number, number] => {
      const a = -Math.PI / 2 + (k * Math.PI) / 12;
      return [X + s * (63 + 8 * Math.cos(a)), 112 + 19 * Math.sin(a)];
    }), { pas: 1.8, r: 0.85, c: "encre" });
    P.disque(X + s * 24, 92, 3.2, { d: 1, r: 0.7, c: "encre" });
  }
  // Le nez et la bouche.
  P.trace([[X - 1, 98], [X - 6, 128], [X + 3, 130]], { pas: 1.8, r: 0.75, c: "encre" });
  P.trace(Array.from({ length: 11 }, (_, k): [number, number] => [X - 17 + 3.4 * k, 156 + 4 * Math.sin((k * Math.PI) / 10)]), { pas: 1.8, r: 0.85, c: "encre" });
  // Trois paires, l'une après l'autre.
  PAIRES.forEach(([dx, cy, rx, ry], k) => {
    P.etape(k === 2 ? "carillon" : "goutte");
    for (const s of [-1, 1]) {
      const cx = X + s * dx;
      forme(P, glande(cx, cy, rx, ry), [cx - rx, cy - ry, cx + rx, cy + ry], "rose", { d: 1.05, r: 0.7, fond: 0.4, e: 1.6 });
    }
    if (k === 2) P.texte(290, 120, "3 paires", { police: "titre", taille: 28, c: "rose" });
  });
};

// Les trois paires s'allument tour à tour, chacune à sa place.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose" || p.e < 2) return [0, 0, 1, 1];
  return [0, 0, p.e - 2 === Math.floor(t * 1.2) % 3 ? 1.6 : 1, 1];
};
