/* dd9b98e2-3d6c-47a2-8565-85cfa8315907 — Au début du XIXe siècle, quel savant montre, en faisant passer la lumière par deux fentes, qu'elle se comporte comme une onde ? → Thomas Young. Une lumière traverse une plaque percée de deux fentes ; les deux ondes qui en repartent se croisent, et l'écran du fond s'allume en bandes claires et sombres, la frange centrale en dernier. */
import { dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physiqueyoung";

const SOURCE: [number, number] = [34, 120];
const XP = 118; // la plaque
const FENTES: [number, number][] = [[XP, 104], [XP, 136]];
const XE = 312; // l'écran
const PAS_ONDE = 16;
const INTERFRANGE = 25;

// Un arc d'onde, de rayon R autour de (cx, cy), gardé entre xmin et xmax.
const arc = (P: Parameters<Dessin>[0], cx: number, cy: number, R: number, demi: number, xmin: number, xmax: number) => {
  const n = Math.max(4, Math.round((2 * demi * R) / 3));
  for (let i = 0; i <= n; i++) {
    const a = -demi + (2 * demi * i) / n;
    const x = cx + R * Math.cos(a);
    const y = cy + R * Math.sin(a);
    if (x < xmin || x > xmax || y < 28 || y > 212) continue;
    P.point(x, y, 0.6, "orange", (0.3 * R) / 200);
  }
};

export const dessin: Dessin = (P) => {
  // Le décor : l'écran du fond.
  P.ligne(XE, 30, XE, 210, { pas: 3, r: 0.6, c: "gris" });
  // La source.
  P.etape("goutte");
  P.bille(SOURCE[0], SOURCE[1], 6, "jaune", 0);
  // L'onde qui arrive sur la plaque.
  P.etape("souffle");
  for (let R = PAS_ONDE; R < XP - SOURCE[0]; R += PAS_ONDE) arc(P, SOURCE[0], SOURCE[1], R, 0.75, SOURCE[0] + 8, XP - 4);
  // La plaque, percée de deux fentes.
  P.etape("goutte");
  const pleins: [number, number][] = [[26, FENTES[0][1] - 5], [FENTES[0][1] + 5, FENTES[1][1] - 5], [FENTES[1][1] + 5, 214]];
  for (const [a, b] of pleins) P.semer(() => true, [XP - 3, a, XP + 3, b], { d: 1.4, r: 0.75, c: "encre", t: (_x, y) => (0.2 * Math.abs(y - 120)) / 94 });
  // Deux ondes repartent, une par fente.
  for (const [fx, fy] of FENTES) {
    P.etape("souffle");
    for (let R = PAS_ONDE; R < 210; R += PAS_ONDE) arc(P, fx, fy, R, 1.3, XP + 5, XE - 5);
  }
  // Les franges s'allument sur l'écran, des bords vers le centre.
  for (const k of [3, 2, 1, 0]) {
    P.etape(k === 0 ? "carillon" : "tic");
    for (const s of k === 0 ? [1] : [-1, 1]) {
      const yc = 120 + s * k * INTERFRANGE;
      const force = 1 - 0.2 * k;
      P.semer(() => true, [XE + 3, yc - 9, XE + 24, yc + 9], {
        d: 1.25,
        r: (_x, y) => 0.55 + 0.35 * Math.cos(((y - yc) / 9) * (Math.PI / 2)) ** 2,
        c: k === 0 ? "rose" : "orange",
        proba: (_x, y) => force * Math.cos(((y - yc) / 9) * (Math.PI / 2)) ** 2,
        t0: 0,
        t1: 0.12,
      });
    }
  }
  P.texte(XP, 14, "1807", { police: "sans", gras: true, taille: 13, c: "encre" });
};

// Les ondes avancent : une crête parcourt chaque famille d'arcs, de sa source vers l'écran ; la frange centrale bat.
const CENTRES: Record<number, [number, number]> = { 2: SOURCE, 4: FENTES[0], 5: FENTES[1] };
export const vie: Vie = (p, _i, t) => {
  const c = CENTRES[p.e];
  if (c) {
    const u = ((dist(p.x, p.y, c[0], c[1]) / (4 * PAS_ONDE) - t * 0.4) % 1 + 1) % 1;
    return [0, 0, 1 + 0.7 * Math.exp(-((u - 0.5) ** 2) / 0.006), 1];
  }
  if (p.c === "rose") return [0, 0, 1 + 0.25 * Math.sin(t * 2.4) ** 2, 1];
  return [0, 0, 1, 1];
};
