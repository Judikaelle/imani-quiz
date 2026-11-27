/* 005b2d30-4da0-432f-9eb4-6fe7a22947de — Quel physicien néo-zélandais a proposé en 1911 le modèle atomique d'un noyau dense entouré d'électrons, à partir de son expérience de la feuille d'or ? → Ernest Rutherford. L'expérience vue de haut : un faisceau de particules alpha frappe une fine feuille d'or au centre d'un écran rond ; presque toutes passent tout droit ou à peine déviées, une seule rebondit vers l'arrière, en rose. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "rutherfordecran";

// L'écran qui guette les impacts, tout autour de la feuille ; il s'ouvre pour laisser entrer le faisceau.
const CX = 196, CY = 124, R = 92;
const OUVERTURE = 0.16;
const surEcran = (a: number): [number, number] => [CX + R * Math.cos(a), CY + R * Math.sin(a)];
// Les sorties : droit devant, ou à peine déviées (angles en radians, 0 = tout droit).
const SORTIES = [0, -0.08, 0.1, 0.03, -0.2, 0.32];
// L'unique rebond, vers l'arrière et vers le haut.
const REBOND = Math.PI + 0.62;

export const dessin: Dessin = (P) => {
  // Le décor : l'écran circulaire et la source des particules.
  const n = 90;
  for (let k = 0; k <= n; k++) {
    const a = Math.PI + OUVERTURE + ((2 * Math.PI - 2 * OUVERTURE) * k) / n;
    P.point(...surEcran(a), 0.7, "gris");
  }
  P.semer(() => true, [20, CY - 12, 50, CY + 12], { d: 1.6, r: 0.7, c: "gris", proba: (x, y) => (x < 22 || x > 48 || y < CY - 10 || y > CY + 10 ? 1 : 0.25) });
  P.texte(35, CY - 24, "α", { police: "sans", gras: true, taille: 16, c: "gris" });
  // La feuille d'or, mince, au centre.
  P.etape("souffle");
  P.semer(() => true, [CX - 2, CY - 34, CX + 2, CY + 34], { d: 1.05, r: 0.75, c: (x) => (x < CX ? "orange" : "jaune"), t: (_x, y) => (0.2 * Math.abs(y - CY)) / 34 });
  P.texte(CX + 6, CY - 44, "feuille d'or", { aligne: "left", police: "sans", gras: true, taille: 13, c: "orange" });
  // Le faisceau, de la source à la feuille.
  P.etape("goutte");
  for (const dy of [-3, 0, 3]) P.ligne(52, CY + dy, CX - 4, CY + dy, { pas: 3, r: 0.75, c: "encre", t0: 0, t1: 0.25 });
  // Chaque particule qui traverse, et son éclair sur l'écran.
  SORTIES.forEach((a) => {
    P.etape("tic");
    const [x, y] = surEcran(a);
    P.ligne(CX + 3, CY, x, y, { pas: 3, r: 0.7, c: "encre", t0: 0, t1: 0.12 });
    P.disque(x, y, 3.4, { d: 0.9, r: 0.65, c: "encre", t0: 0.12, t1: 0.14 });
  });
  // Une seule revient en arrière.
  P.etape("carillon");
  const [x, y] = surEcran(REBOND);
  P.ligne(CX - 3, CY - 1, x, y, { pas: 2.2, r: 0.95, c: "rose", t0: 0, t1: 0.2 });
  P.disque(x, y, 4.6, { d: 0.85, r: 0.75, c: "rose", t0: 0.2, t1: 0.22 });
  P.disque(CX - 2, CY - 1, 2.2, { d: 0.7, r: 0.7, c: "rose", t0: 0, t1: 0.02 });
};

// Les particules filent le long du faisceau ; l'éclair de celle qui rebondit bat.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose" && Math.hypot(p.x - CX, p.y - CY) > R - 6, vies.respire(...surEcran(REBOND), { ampl: 0.35, v: 3 })],
  [(p) => p.c === "encre" && Math.hypot(p.x - CX, p.y - CY) < R - 5, vies.vague({ v: 110, ampl: 0.9, large: 100 })],
);
