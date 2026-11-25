/* dd5823aa-f869-4f5c-b159-cb4fe890ad90 — Comment appelle-t-on le procédé de composition qui reprend une mélodie ou un motif en allongeant la durée de chacune de ses notes ? → L'augmentation. En haut, quatre croches liées ; en bas, les mêmes quatre notes, aux mêmes hauteurs, devenues des noires qui prennent deux fois plus de place. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "musiqueaugmentation";

// Deux portées : la mélodie, puis son augmentation.
const EC = 11;
const BAS_HAUT = 74, BAS_BAS = 196;
const X_PORTEE: [number, number] = [22, 268];
// La mélodie : quatre hauteurs, en demi-interlignes au-dessus de la ligne du bas (toutes sous la ligne du milieu : hampe en haut).
const HAUTEURS = [1, 3, 2, 4];
const XH = [56, 88, 120, 152];
const XB = [56, 120, 184, 248];
const RX = 6.4, RY = 4.4, INCL = -0.35;
const HAMPE = 3.3 * EC;
const yDe = (bas: number, h: number) => bas - (h * EC) / 2;

// Une note : sa tête pleine, penchée, et sa hampe jusqu'à `haut`.
function note(P: Pinceau, x: number, y: number, haut: number, c: Couleur) {
  P.semer(
    (px, py) => {
      const [dx, dy] = [px - x, py - y];
      const [u, v] = [dx * Math.cos(INCL) + dy * Math.sin(INCL), -dx * Math.sin(INCL) + dy * Math.cos(INCL)];
      return (u / RX) ** 2 + (v / RY) ** 2 <= 1;
    },
    [x - RX - 1, y - RX, x + RX + 1, y + RX],
    { d: 0.95, r: 0.72, c, t0: 0, t1: 0.06 },
  );
  P.ligne(x + RX - 0.8, y - 2, x + RX - 0.8, haut, { pas: 1.7, r: 0.72, c, t0: 0.04, t1: 0.12 });
}
// La ligature des croches : à hauteur fixe, au-dessus de la plus haute note.
const LIG = yDe(BAS_HAUT, Math.max(...HAUTEURS)) - HAMPE;

export const dessin: Dessin = (P) => {
  // Le décor : les deux portées.
  for (const bas of [BAS_HAUT, BAS_BAS])
    for (let k = 0; k < 5; k++) P.ligne(X_PORTEE[0], bas - k * EC, X_PORTEE[1], bas - k * EC, { pas: 3, r: 0.55, c: "pale" });
  // Quatre croches, une à une ; la dernière ferme la ligature.
  XH.forEach((x, k) => {
    P.etape("tic");
    note(P, x, yDe(BAS_HAUT, HAUTEURS[k]), LIG, "encre");
    if (k === 3) {
      P.semer(() => true, [XH[0] + RX - 1.6, LIG, x + RX, LIG + 4.5], { d: 1, r: 0.72, c: "encre", t: (px) => 0.12 + (0.15 * (px - XH[0])) / (x - XH[0]) });
      P.texte(280, BAS_HAUT - 2 * EC, "croches", { aligne: "left", police: "sans", gras: true, taille: 15, c: "encre" });
    }
  });
  // Les mêmes notes, deux fois plus longues : des noires, deux fois plus espacées.
  XB.forEach((x, k) => {
    const fin = k === XB.length - 1;
    P.etape(fin ? "carillon" : "goutte");
    const y = yDe(BAS_BAS, HAUTEURS[k]);
    // Un fil pâle relie chaque croche à sa noire : la même note, plus loin.
    P.ligne(XH[k], BAS_HAUT + 9, x, BAS_BAS - 4 * EC - HAMPE + 6, { pas: 3.4, r: 0.6, c: "pale", t0: 0, t1: 0.1 });
    note(P, x, y, y - HAMPE, "rose");
    if (fin) P.texte(280, BAS_BAS - 2 * EC, "noires", { aligne: "left", police: "sans", gras: true, taille: 15, c: "rose" });
  });
};

// La mélodie se joue : les croches s'allument vite, puis les noires, deux fois plus lentement.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0 || p.y < LIG + 5) return [0, 0, 1, 1];
  // Une seconde pour les quatre croches, deux pour les quatre noires.
  const tau = t % 3;
  const allume = p.e <= 4 ? tau < 1 && Math.floor(tau / 0.25) === p.e - 1 : tau >= 1 && Math.floor((tau - 1) / 0.5) === p.e - 5;
  return [0, 0, allume ? 1.6 : 1, 1];
};
