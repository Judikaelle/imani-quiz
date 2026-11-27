/* 7abcc5ce-cbe1-494c-9204-bdccd9c9ac49 — Quelle structure du cerveau régule la température, la faim et de nombreuses hormones, reliant système nerveux et système hormonal ? → L'hypothalamus. Un cerveau en coupe, de profil : l'hypophyse pend sous sa base et répand ses hormones vers le corps ; au-dessus d'elle, l'hypothalamus, rose, qui la commande. */
import { dist, dansPoly, distBord, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "cerveauhypo";

// Le cerveau de profil, le front à gauche : un dôme au ventre aplati.
const CX = 215, CY = 92, RX = 105, RY = 70;
const CERVEAU: [number, number][] = Array.from({ length: 72 }, (_, k): [number, number] => {
  const a = (k * 2 * Math.PI) / 72;
  const s = Math.sin(a);
  return [CX + RX * Math.cos(a), CY + RY * s * (s > 0 ? 0.64 : 1)];
});
// Le cerveau se sème en 160 000 essais, chacun dans un contour de 72 sommets : on range les arêtes par bandes
// horizontales, et un essai ne regarde que celles de sa bande. Même réponse que dansPoly, sans le coût.
const NB = 48, YMIN = Math.min(...CERVEAU.map((p) => p[1])), YMAX = Math.max(...CERVEAU.map((p) => p[1])), HB = (YMAX - YMIN) / NB;
const BANDES = Array.from({ length: NB }, (_, k) =>
  CERVEAU.map((b, i) => [CERVEAU[(i + CERVEAU.length - 1) % CERVEAU.length], b] as const).filter(
    ([[, ya], [, yb]]) => Math.floor((Math.min(ya, yb) - YMIN) / HB) <= k && k <= Math.floor((Math.max(ya, yb) - YMIN) / HB),
  ),
);
const dansCerveau = (x: number, y: number) => {
  if (y < YMIN || y >= YMAX) return false;
  let d = false;
  for (const [[xj, yj], [xi, yi]] of BANDES[Math.min(NB - 1, Math.floor((y - YMIN) / HB))])
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  return d;
};
const dansCervelet = (x: number, y: number) => ((x - 284) / 32) ** 2 + ((y - 146) / 20) ** 2 <= 1 && y > 131 && !dansCerveau(x, y);
const TRONC: [number, number][] = [[226, 130], [250, 132], [252, 160], [258, 222], [243, 222], [234, 170], [226, 152]];
// Le corps calleux : l'arc pâle qui se voit au milieu d'un cerveau coupé en deux.
const dansCalleux = (x: number, y: number) => { const q = ((x - 212) / 54) ** 2 + ((y - 112) / 30) ** 2; return y < 114 && q < 1 && q > 0.62; };
// L'hypothalamus, à la base, et l'hypophyse pendue à sa tige.
const HT: [number, number] = [206, 133];
const HP: [number, number] = [193, 172];
const dansHT = (x: number, y: number) => ((x - HT[0]) / 14) ** 2 + ((y - HT[1]) / 7.5) ** 2 <= 1;
// Les hormones : trois traînées qui descendent vers le reste du corps.
const TRAINEES = [-1, 0, 1].map((s) => Array.from({ length: 14 }, (_, k): [number, number] => {
  const u = (k + 1) / 14;
  return [HP[0] + s * 28 * u * u + 4 * Math.sin(u * 7 + s), HP[1] + 10 + 46 * u];
}));

export const dessin: Dessin = (P) => {
  // Le cerveau : son contour serré, quelques circonvolutions, le cervelet et le tronc.
  P.etape("souffle");
  forme(P, (x, y) => dansCerveau(x, y) && !dansHT(x, y), [CX - RX, CY - RY, CX + RX, CY + RY], "encre", { d: 1.6, r: 0.75, fond: 0.0, e: 2.2, t: (x) => (0.3 * (x - 110)) / 210 });
  // Les circonvolutions : des sillons qui serpentent entre le bord et le corps calleux.
  for (let k = 0; k < 110; k++) {
    let [x, y] = [CX + (P.rng() - 0.5) * 1.7 * RX, CY + (P.rng() - 0.6) * 1.6 * RY];
    if (!dansCerveau(x, y) || dansCalleux(x, y) || distBord(x, y, CERVEAU) < 7 || y > 118) continue;
    let a = P.rng() * 2 * Math.PI;
    for (let j = 0; j < 13; j++) {
      a += (P.rng() - 0.5) * 1.6;
      const [nx, ny] = [x + 2.4 * Math.cos(a), y + 2.4 * Math.sin(a)];
      if (!dansCerveau(nx, ny) || distBord(nx, ny, CERVEAU) < 5 || dansCalleux(nx, ny) || ny > 120) break;
      [x, y] = [nx, ny];
      P.point(x, y, 0.6, "gris", 0.1 + 0.2 * P.rng());
    }
  }
  forme(P, dansCalleux, [158, 82, 266, 114], "gris", { d: 1.3, r: 0.6, fond: 0.35 });
  forme(P, dansCervelet, [256, 129, 320, 167], "encre", { d: 1.5, r: 0.7, fond: 0.12, t: (x) => (0.3 * (x - 256)) / 64 });
  for (const r of [12, 20, 28, 36]) P.trace(Array.from({ length: 20 }, (_, j): [number, number] => [256 + r * Math.cos(-0.8 + (j / 19) * 1.7), 147 + r * 0.7 * Math.sin(-0.8 + (j / 19) * 1.7)]), { pas: 2, r: 0.65, c: "gris" });
  forme(P, (x, y) => dansPoly(x, y, TRONC) && !dansCerveau(x, y), [224, 126, 260, 222], "encre", { d: 1.6, r: 0.7, fond: 0.12 });
  // L'hypophyse, la « glande maîtresse », au bout de sa tige.
  P.etape("goutte");
  P.ligne(HT[0] - 4, HT[1] + 7, HP[0] + 1, HP[1] - 6, { pas: 1.4, r: 0.75, c: "orange" });
  forme(P, (x, y) => dist(x, y, HP[0], HP[1]) <= 7.5, [HP[0] - 8, HP[1] - 8, HP[0] + 8, HP[1] + 8], "orange", { d: 1.05, r: 0.75, fond: 0.45 });
  P.texte(HP[0] - 13, HP[1] + 1, "hypophyse", { aligne: "right", police: "sans", gras: true, taille: 14, c: "orange" });
  // Ses hormones partent vers le reste du corps.
  P.etape("souffle");
  for (const tr of TRAINEES) tr.forEach(([x, y], k) => P.point(x, y, 1.15 - 0.03 * k, "orange", (0.3 * k) / 14));
  // La réponse : l'hypothalamus, juste au-dessus, qui la commande.
  P.etape("carillon");
  forme(P, dansHT, [HT[0] - 15, HT[1] - 8, HT[0] + 15, HT[1] + 8], "rose", { d: 1, r: 0.8, fond: 0.5 });
  P.ligne(HT[0] - 13, HT[1] + 5, 183, 147, { pas: 1.8, r: 0.6, c: "rose" });
  P.texte(180, 150, "hypothalamus", { aligne: "right", police: "sans", gras: true, taille: 15, c: "rose" });
};

// L'ordre descend : une onde part de l'hypothalamus, passe par la tige, l'hypophyse, puis les hormones.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2 || p.y < HT[1] - 9) return [0, 0, 1, 1];
  const u = dist(p.x, p.y, HT[0], HT[1]) - ((t * 32) % 110);
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 60), 1];
};
