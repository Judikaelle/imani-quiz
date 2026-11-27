/* f56b4436-8311-45bd-92de-e14483722569 — Selon les mesures officielles chinoises publiées en 2012, incluant embranchements et sections aujourd'hui détruites, quelle est la longueur totale de la Grande Muraille de Chine ? → Environ 21 200 km. Deux murailles à la même échelle : celle de l'étude de 2009, une seule dynastie, 8 850 km ; puis celle de 2012, toutes sections comptées, qui court jusqu'à 21 196 km. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "murailletotale";

const X0 = 30, ECHELLE = 300 / 21196;
const xDe = (km: number) => X0 + km * ECHELLE;
const Y1 = 86, Y2 = 160;

/** Le haut de la muraille en x : des créneaux tous les 12, une tour tous les 60. */
const H = 16;
const haut = (x: number, y: number) => {
  const u = x - X0;
  if (Math.abs((u % 60) - 30) <= 7) return y - H - 14;
  return u % 12 < 6 ? y - H - 5 : y - H;
};

/** Un pan de muraille, de xa à xb, posé sur y : un contour net, un dedans clairsemé. */
function muraille(P: Pinceau, xa: number, xb: number, y: number, c: Couleur, t0: number, t1: number, joint: "gauche" | "droite" | null = null) {
  const coupes = [xa];
  for (let x = X0; x < xb; x += 6) if (x > xa) coupes.push(x);
  for (let x = X0 + 23; x < xb; x += 60) for (const b of [x, x + 14]) if (b > xa && b < xb) coupes.push(b);
  coupes.push(xb);
  coupes.sort((m, n) => m - n);
  const pts: [number, number][] = [[xa, y]];
  for (let k = 0; k < coupes.length - 1; k++) {
    const h = haut((coupes[k] + coupes[k + 1]) / 2, y);
    pts.push([coupes[k], h], [coupes[k + 1], h]);
  }
  pts.push([xb, y]);
  const t = (x: number) => t0 + ((t1 - t0) * (x - xa)) / Math.max(1, xb - xa);
  for (let k = 1; k < pts.length; k++) {
    const [[ax, ay], [bx, by]] = [pts[k - 1], pts[k]];
    // Deux pans qui se suivent ne montrent pas leur jointure.
    if ((k === 1 && joint === "gauche") || (k === pts.length - 1 && joint === "droite")) continue;
    P.ligne(ax, ay, bx, by, { pas: 1.4, r: 0.7, c, t0: t(ax), t1: t(bx) });
  }
  P.semer((x, py) => x > xa + 1 && x < xb - 1 && py < y - 1 && py > haut(x, y) + 1, [xa, y - H - 14, xb, y], { d: 2.3, r: 0.55, c, proba: () => 0.45, t: (x) => t(x) });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol sous chaque muraille, de la même longueur, à la même échelle.
  for (const y of [Y1, Y2]) P.ligne(X0 - 6, y + 3, xDe(21196) + 6, y + 3, { pas: 3.4, r: 0.55, c: "pale" });
  // 2009 : une seule dynastie.
  P.etape("souffle");
  muraille(P, X0, xDe(8850), Y1, "gris", 0, 0.35);
  P.texte(xDe(8850) + 12, Y1 - 6, "8 850 km", { aligne: "left", police: "sans", gras: true, taille: 16, c: "gris" });
  // 2012 : toutes les sections, la même longueur d'abord…
  P.etape("souffle");
  muraille(P, X0, xDe(8850), Y2, "rose", 0, 0.35, "droite");
  // … puis tout le reste.
  P.etape("carillon");
  muraille(P, xDe(8850), xDe(21196), Y2, "rose", 0, 0.6, "gauche");
  P.texte(180, Y2 + 40, "21 196 km", { police: "titre", taille: 28, c: "rose" });
};

// On longe la grande muraille : une lueur la parcourt d'un bout à l'autre.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose", v: 80, ampl: 0.8, large: 120 });
