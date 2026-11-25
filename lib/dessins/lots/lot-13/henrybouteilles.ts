/* 291e942c-2458-4405-8d08-46de8fe9b882 — En quelle année le chimiste britannique William Henry formule-t-il la loi énonçant que la quantité de gaz dissous dans un liquide est proportionnelle à sa pression partielle au-dessus de ce liquide — un phénomène qui explique le dégazage du CO2 à l'ouverture d'une boisson gazeuse ? → 1803. Deux bouteilles : fermée, seize molécules de gaz serrées au-dessus du liquide et seize dissoutes dedans ; ouverte, quatre au-dessus et quatre dedans, le reste s'échappe en bulles. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "henrybouteilles";

const SOL = 212, NIVEAU = 122, GAUCHE = 104, DROITE = 256;
// La bouteille : un goulot, une épaule, un corps.
const demi = (y: number) => (y < 64 ? 10 : y < 94 ? 10 + 18 * Math.sin((Math.PI / 2) * ((y - 64) / 30)) : 28);
const dans = (cx: number) => (x: number, y: number) => y >= 42 && y <= SOL - 2 && Math.abs(x - cx) <= demi(y);
const contour = (cx: number): [number, number][] => {
  const ys = Array.from({ length: 43 }, (_, k) => 42 + k * 4);
  return [...ys.map((y): [number, number] => [cx - demi(y), y]), ...ys.reverse().map((y): [number, number] => [cx + demi(y), y])];
};
// Les bulles de la bouteille ouverte, et le gaz qui s'en va par le goulot.
const BULLES: [number, number][] = [[DROITE - 14, 196], [DROITE + 8, 178], [DROITE - 4, 158], [DROITE + 16, 140], [DROITE - 18, 150], [DROITE + 2, 200]];
const ENVOL: [number, number][] = [[DROITE - 4, 30], [DROITE + 6, 20], [DROITE - 8, 12], [DROITE + 12, 34]];

// n molécules dans une zone, sans qu'elles se touchent.
const molecules = (P: Pinceau, n: number, cx: number, y0: number, y1: number, ecart: number) => {
  const deja: [number, number][] = [];
  for (let essai = 0; deja.length < n && essai < 4000; essai++) {
    const x = cx - 26 + 52 * P.rng(), y = y0 + (y1 - y0) * P.rng();
    if (Math.abs(x - cx) > demi(y) - 5 || deja.some(([a, b]) => Math.hypot(a - x, b - y) < ecart)) continue;
    deja.push([x, y]);
  }
  deja.forEach(([x, y], k) => P.bille(x, y, 2.2, "indigo", (0.3 * k) / n));
};

const bouteille = (P: Pinceau, cx: number) => {
  P.trace(contour(cx), { ferme: true, pas: 1.8, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
  forme(P, (x, y) => dans(cx)(x, y) && y >= NIVEAU, [cx - 28, NIVEAU, cx + 28, SOL], "bleu", { d: 2.2, fond: 0.18, r: 0.6, t: (_x, y) => (0.25 * (SOL - y)) / (SOL - NIVEAU) });
};

export const dessin: Dessin = (P) => {
  // Le décor : la table.
  P.ligne(30, SOL + 3, 330, SOL + 3, { pas: 3.4, r: 0.6, c: "pale" });
  // Fermée : le gaz serré au-dessus du liquide, et autant dissous dedans.
  P.etape("souffle");
  bouteille(P, GAUCHE);
  P.semer((x, y) => Math.abs(x - GAUCHE) <= 12 && y >= 32 && y <= 42, [GAUCHE - 12, 32, GAUCHE + 12, 42], { d: 1.1, r: 0.7, c: "encre" });
  P.etape("goutte");
  molecules(P, 16, GAUCHE, 48, NIVEAU - 4, 9);
  molecules(P, 16, GAUCHE, NIVEAU + 8, SOL - 8, 13);
  // Ouverte : le bouchon posé à côté, peu de gaz au-dessus, peu dissous.
  P.etape("souffle");
  bouteille(P, DROITE);
  P.semer((x, y) => Math.abs(x - (DROITE + 50)) <= 12 && y >= SOL - 10 && y <= SOL, [DROITE + 38, SOL - 10, DROITE + 62, SOL], { d: 1.1, r: 0.7, c: "encre" });
  P.etape("goutte");
  molecules(P, 4, DROITE, 52, NIVEAU - 6, 14);
  molecules(P, 4, DROITE, NIVEAU + 8, SOL - 8, 26);
  // Le reste s'échappe : des bulles montent, le gaz sort par le goulot.
  P.etape("souffle");
  BULLES.forEach(([x, y], k) => P.cercle(x, y, 2.6 + (k % 3) * 0.7, { pas: 1.5, r: 0.6, c: "indigo", t0: 0.05 * k }));
  ENVOL.forEach(([x, y], k) => P.bille(x, y, 2.2, "indigo", 0.2 + 0.05 * k));
  // La réponse.
  P.etape("carillon");
  P.texte(180, 40, "1803", { police: "titre", taille: 36, c: "rose" });
};

// Les bulles montent dans le liquide, et le gaz échappé s'élève au-dessus du goulot.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 5) return [0, 0, 1, 1];
  const centres = [...BULLES, ...ENVOL];
  let j = 0, m = Infinity;
  centres.forEach(([a, b], q) => {
    const d = (p.x - a) ** 2 + (p.y - b) ** 2;
    if (d < m) [m, j] = [d, q];
  });
  const u = (t * 0.45 + j * 0.37) % 1;
  return [0, -7 * u, 1, Math.min(1, 4 * (1 - u))];
};
