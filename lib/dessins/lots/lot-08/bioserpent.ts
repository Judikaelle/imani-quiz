/* 12dde886-4378-4415-bb4c-9add2c167cdc — Combien de vertèbres possède, approximativement, un serpent ? → Entre 160 et 400, selon l'espèce. Le squelette d'un serpent déroulé : un crâne, puis cent soixante vertèbres — le bas de la fourchette — qui défilent par dizaines ; celles du tronc portent leur paire de côtes, celles de la queue n'en ont pas. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "bioserpent";
const N = 160, QUEUE = 34;
// La colonne : une ondulation, la tête à gauche.
const courbe = (s: number): [number, number] => [72 + 262 * s, 112 + 62 * Math.sin(2 * Math.PI * 1.75 * s - Math.PI / 2) * (1 - 0.25 * s)];
const FIN = 400;
const TRACE = Array.from({ length: FIN + 1 }, (_, k) => courbe(k / FIN));
const CUM = TRACE.reduce<number[]>((acc, p, k) => (k ? [...acc, acc[k - 1] + Math.hypot(p[0] - TRACE[k - 1][0], p[1] - TRACE[k - 1][1])] : [0]), []);
// La place de la vertèbre k, à égale distance le long de la colonne, et sa direction.
const VERTEBRES = Array.from({ length: N }, (_, k) => {
  const d = (CUM[FIN] * (k + 0.5)) / N;
  let j = 1;
  while (CUM[j] < d) j++;
  const [a, b] = [TRACE[j - 1], TRACE[j]];
  const u = (d - CUM[j - 1]) / (CUM[j] - CUM[j - 1]);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, tx: (b[0] - a[0]) / L, ty: (b[1] - a[1]) / L };
});
const [HX, HY] = courbe(0);
export const dessin: Dessin = (P) => {
  // Le crâne : une tête en pointe, l'orbite vide.
  P.etape("souffle");
  const a = Math.atan2(VERTEBRES[0].ty, VERTEBRES[0].tx);
  const ca = Math.cos(a), sa = Math.sin(a);
  const local = (x: number, y: number) => [(x - HX) * ca + (y - HY) * sa, -(x - HX) * sa + (y - HY) * ca];
  const crane = (x: number, y: number) => {
    const [u, v] = local(x, y);
    // u < 0 vers le museau : large à l'arrière, effilé devant, deux orbites vides.
    if (u > 2 || u < -36) return false;
    const larg = u > -6 ? 10 * Math.sqrt(Math.max(0, 1 - ((u + 6) / 8) ** 2)) : u > -26 ? 10 - (3.5 * (-6 - u)) / 20 : 6.5 * Math.sqrt(Math.max(0, 1 - ((u + 26) / 10) ** 2));
    return Math.abs(v) < larg && Math.hypot(u + 18, Math.abs(v) - 4.6) > 2.6;
  };
  forme(P, crane, [HX - 36, HY - 36, HX + 36, HY + 36], "encre", { d: 1.05, r: 0.8, fond: 0.18, e: 1.3 });
  // Les vertèbres, par dizaines ; les côtes du tronc avec elles.
  for (let g = 0; g < N / 10; g++) {
    P.etape(g === N / 10 - 1 ? "carillon" : "tic");
    for (let k = g * 10; k < g * 10 + 10; k++) {
      const { x, y, tx, ty } = VERTEBRES[k];
      const dt = 0.012 * (k - g * 10);
      const queue = k >= N - QUEUE;
      const r = queue ? 0.5 + (0.7 * (N - k)) / QUEUE : 1.25;
      P.point(x, y, r, "encre", dt);
      if (!queue) {
        // Une paire de côtes, perpendiculaire, courbée vers l'arrière ; plus courtes au cou et vers la queue.
        const long = 5 + 10 * Math.sin((Math.PI * (k + 6)) / (N - QUEUE + 12));
        for (const cote of [1, -1]) {
          const nx = -ty * cote, ny = tx * cote;
          P.trace(
            [
              [x + nx * 2, y + ny * 2],
              [x + nx * long * 0.6 + tx * 1.2, y + ny * long * 0.6 + ty * 1.2],
              [x + nx * long + tx * 3.5, y + ny * long + ty * 3.5],
            ],
            { pas: 1.3, r: 0.5, c: "gris", t0: dt, t1: dt + 0.05 },
          );
        }
      }
    }
    if (g === N / 10 - 1) P.texte(180, 222, "160 à 400 vertèbres", { police: "sans", gras: true, taille: 16, c: "rose" });
  }
};
// Le serpent ondule : une vague court le long du corps, de la tête vers la queue.
export const vie: Vie = (p, _i, t) => [0, 2.2 * Math.sin(0.045 * p.x - 2.4 * t) * Math.min(1, (p.x - 30) / 40), 1, 1];
