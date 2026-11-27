/* 787f4a1a-08fd-4b28-a5bc-0972e8a9c843 — En contrepoint, comment appelle-t-on le déplacement où une voix monte tandis que l'autre descend ? → Le mouvement contraire. Deux voix en rondes sur une portée, une note par mesure : la voix du haut monte d'un degré à chaque mesure pendant que celle du bas descend d'autant, et elles s'écartent. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "musiquecontraire";

// La portée : cinq lignes, de 18 en 18 ; un degré vaut un demi-interligne.
const L0 = 80, EC = 18, DEG = EC / 2;
const LIGNES = Array.from({ length: 5 }, (_, k) => L0 + k * EC);
// Cinq mesures, une ronde par voix et par mesure.
const XS = [80, 135, 190, 245, 300];
// La voix du haut part de l'interligne du milieu et monte ; celle du bas part une tierce dessous et descend.
const HAUT = XS.map((_, k) => L0 + 1.5 * EC - k * DEG);
const BAS = XS.map((_, k) => L0 + 2.5 * EC + k * DEG);
const MILIEU = (HAUT[0] + BAS[0]) / 2;

/** Une ronde : un ovale creux, plus épais sur ses flancs. */
function ronde(P: Pinceau, x: number, y: number, c: Couleur) {
  P.semer(
    (px, py) => {
      const dx = px - x, dy = py - y;
      if ((dx / 10) ** 2 + (dy / 6.6) ** 2 > 1) return false;
      // Le trou, penché.
      const u = dx * Math.cos(0.6) + dy * Math.sin(0.6), v = -dx * Math.sin(0.6) + dy * Math.cos(0.6);
      return (u / 5) ** 2 + (v / 3.1) ** 2 > 1;
    },
    [x - 10.5, y - 7, x + 10.5, y + 7],
    { d: 0.95, r: 0.7, c, t0: 0, t1: 0.08 },
  );
}

/** Une flèche le long d'une voix, décalée de `dy`. */
function fleche(P: Pinceau, ys: number[], dy: number) {
  const [x0, x1] = [XS[0] - 12, XS[4] + 16];
  const pente = (ys[4] - ys[0]) / (XS[4] - XS[0]);
  const y = (x: number) => ys[0] + (x - XS[0]) * pente + dy;
  P.ligne(x0, y(x0), x1, y(x1), { pas: 2.2, r: 1, c: "rose", t0: 0, t1: 0.3 });
  const a = Math.atan(pente);
  for (const s of [-1, 1]) {
    const b = a + Math.PI + s * 0.5;
    P.ligne(x1, y(x1), x1 + 10 * Math.cos(b), y(x1) + 10 * Math.sin(b), { pas: 2, r: 1, c: "rose", t0: 0.3, t1: 0.35 });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : la portée, ses barres de mesure, la double barre finale.
  for (const y of LIGNES) P.ligne(30, y, 330, y, { pas: 3, r: 0.6, c: "gris" });
  for (let k = 1; k < 5; k++) P.ligne((XS[k - 1] + XS[k]) / 2, LIGNES[0], (XS[k - 1] + XS[k]) / 2, LIGNES[4], { pas: 3, r: 0.6, c: "pale" });
  for (const x of [326, 330]) P.ligne(x, LIGNES[0], x, LIGNES[4], { pas: 2.5, r: 0.7, c: "pale" });
  // Une mesure après l'autre : les deux voix ensemble, la haute monte, la basse descend.
  XS.forEach((x, k) => {
    P.etape("goutte");
    ronde(P, x, HAUT[k], "encre");
    ronde(P, x, BAS[k], "bleu");
  });
  // Le mouvement : deux sens contraires.
  P.etape("carillon");
  fleche(P, HAUT, -17);
  fleche(P, BAS, 17);
  P.texte(180, 216, "mouvement contraire", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Les deux voix respirent en s'écartant : la haute monte un peu, la basse descend d'autant.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0) return [0, 0, 1, 1];
  const s = 1.6 * (1 - Math.cos(t * 1.4));
  return [0, p.y < MILIEU ? -s : s, 1, 1];
};
