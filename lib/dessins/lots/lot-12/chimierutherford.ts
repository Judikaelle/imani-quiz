/* 595a519a-d198-44f2-998c-c49af02c82ee — Quel scientifique a proposé, en 1911, un modèle « planétaire » de l'atome avec un noyau central ? → Ernest Rutherford. Des tirs traversent trois atomes d'or presque vides sans dévier ; un seul est dévié, un autre rebondit, et le noyau minuscule s'allume au centre de chaque atome. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimierutherford";

const XA = 210;
const RA = 36;
const ATOMES: [number, number][] = [[XA, 44], [XA, 120], [XA, 196]];
const X0 = 24;
// Les tirs qui passent tout droit, loin des noyaux.
const DROITS = [22, 34, 64, 92, 148, 172, 224];

export const dessin: Dessin = (P) => {
  // Le décor : la feuille d'or, vue de tout près — trois atomes, presque vides.
  for (const [x, y] of ATOMES) P.cercle(x, y, RA, { pas: 2.6, r: 0.65, c: "jaune" });
  // Les tirs passent, l'un après l'autre, sans rien rencontrer.
  for (const y of DROITS) {
    P.etape("tic");
    P.ligne(X0, y, 338, y, { pas: 3.2, r: 0.7, c: "gris", t0: 0, t1: 0.25 });
  }
  // Un tir frôle un noyau, et dévie.
  P.etape("goutte");
  P.ligne(X0, 114, XA - 6, 114, { pas: 3.2, r: 0.7, c: "encre", t0: 0, t1: 0.2 });
  P.trace([[XA - 6, 114], [XA + 4, 110], [XA + 20, 100], [338, 64]], { pas: 3.2, r: 0.7, c: "encre", t0: 0.2, t1: 0.3 });
  // Un autre rebondit vers le tireur.
  P.etape("tonnerre");
  P.ligne(X0, 196, XA - 6, 196, { pas: 3.2, r: 0.8, c: "rouge", t0: 0, t1: 0.2 });
  P.trace([[XA - 6, 196], [XA - 16, 200], [60, 228]], { pas: 3.2, r: 0.8, c: "rouge", t0: 0.2, t1: 0.35 });
  // Le noyau : minuscule, dense, au centre de chaque atome.
  P.etape("carillon");
  for (const [x, y] of ATOMES) P.disque(x, y, 3.6, { d: 0.85, r: 0.75, c: "rose", t0: 0, t1: 0.1 });
  P.texte(XA + 44, 128, "noyau", { aligne: "left", police: "sans", gras: true, taille: 14, c: "rose" });
};

// Les noyaux battent ; une lueur file le long des tirs.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", (_p, _i, t) => [0, 0, 1 + 0.45 * Math.sin(t * 2.2) ** 2, 1]],
  [(p) => p.c === "gris" || p.c === "encre" || p.c === "rouge", vies.vague({ v: 120, ampl: 0.8, large: 120 })],
);
