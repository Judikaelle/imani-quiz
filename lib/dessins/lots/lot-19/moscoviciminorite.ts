/* e62d59de-8798-4d1f-9ec5-72be47ca6086 — Quel psychologue social roumano-français a théorisé le concept d'« influence minoritaire », montrant qu'une minorité cohérente et constante peut faire évoluer les positions d'une majorité ? → Serge Moscovici. Une diapositive bleue ; deux complices, la minorité, disent « vert », les autres « bleu »… puis une personne de plus dit « vert », en rose. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "moscoviciminorite";

// Six personnes en rang ; les deux de gauche sont les complices.
const XS = [44, 100, 156, 212, 268, 324];
const TETE = 156, PIED = 214;
const BULLE = 116;
// Ce que dit chacune : les deux complices, puis les quatre autres ; la troisième se laisse gagner.
const MINORITE = [0, 1];
const CONVERTIE = 2;
const ECRAN = rect(130, 16, 238, 78);

function personne(P: Pinceau, x: number, c: Couleur) {
  P.bille(x, TETE, 9, c, 0);
  P.semer(
    (px, py) => {
      // Les épaules arrondies, puis le buste qui s'affine un peu vers le bas.
      if (py < TETE + 12 || py > PIED) return false;
      const dx = Math.abs(px - x);
      if (py < TETE + 20) return dx <= 15 * Math.sqrt(1 - ((TETE + 20 - py) / 8) ** 2);
      return dx <= 15 - (3 * (py - TETE - 20)) / (PIED - TETE - 20);
    },
    [x - 16, TETE + 12, x + 16, PIED],
    { d: 1.5, r: 0.7, c, proba: (px) => (Math.abs(px - x) > 11 ? 1 : 0.35), t0: 0.02, t1: 0.1 },
  );
}

// Une bulle de parole, remplie de la couleur dite.
function bulle(P: Pinceau, x: number, c: Couleur, bord: Couleur) {
  P.semer((px, py) => ((px - x) / 19) ** 2 + ((py - BULLE) / 12) ** 2 <= 1, [x - 19, BULLE - 12, x + 19, BULLE + 12], {
    d: 1.2,
    r: 0.72,
    c: (px, py) => (((px - x) / 19) ** 2 + ((py - BULLE) / 12) ** 2 > 0.72 ? bord : c),
    proba: (px, py) => (((px - x) / 19) ** 2 + ((py - BULLE) / 12) ** 2 > 0.72 ? 1 : 0.55),
    t0: 0,
    t1: 0.1,
  });
  aplat(P, [[x - 6, BULLE + 10], [x + 2, BULLE + 10], [x - 4, BULLE + 21]], bord, { d: 1, r: 0.7, fond: 0.6, bord: 1.2, t0: 0.08, t1: 0.12 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol de la salle.
  P.ligne(14, PIED + 3, 346, PIED + 3, { pas: 3.4, r: 0.6, c: "pale" });
  // La diapositive, bleue sans aucun doute.
  P.etape("souffle");
  P.trace(ECRAN, { ferme: true, pas: 1.8, r: 0.8, c: "encre" });
  aplat(P, rect(136, 22, 232, 72), "bleu", { d: 1.3, r: 0.75, fond: 0.55, bord: 3 });
  // Les six personnes : la minorité en encre, les autres en gris.
  P.etape("souffle");
  XS.forEach((x, k) => personne(P, x, MINORITE.includes(k) ? "encre" : "gris"));
  P.texte((XS[0] + XS[1]) / 2, PIED + 15, "minorité", { police: "sans", gras: true, taille: 13, c: "encre" });
  // Les deux complices disent « vert », sans varier.
  for (const k of MINORITE) {
    P.etape("goutte");
    bulle(P, XS[k], "vert", "vert");
  }
  // Les autres disent « bleu ».
  for (const k of [3, 4, 5]) {
    P.etape("tic");
    bulle(P, XS[k], "bleu", "gris");
  }
  // Et une de plus se met à dire « vert ».
  P.etape("carillon");
  bulle(P, XS[CONVERTIE], "vert", "rose");
};

// Les bulles « vert » battent ensemble, au même rythme, constantes ; celle qui vient de céder bat avec elles.
const BULLES_VERTES = [...MINORITE, CONVERTIE].map((k) => XS[k]);
export const vie: Vie = (p, _i, t) => {
  if (p.y > BULLE + 22 || p.y < BULLE - 13) return [0, 0, 1, 1];
  const x = BULLES_VERTES.find((bx) => Math.abs(p.x - bx) <= 20);
  if (x === undefined) return [0, 0, 1, 1];
  const s = 0.06 * Math.max(0, Math.sin(t * 2.6)) ** 2;
  return [(p.x - x) * s, (p.y - BULLE) * s, 1, 1];
};
