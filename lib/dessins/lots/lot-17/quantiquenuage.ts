/* b6adfe71-d7df-411e-b2cd-a27edffb1caa — Comment appelle-t-on la branche de la physique qui étudie les phénomènes à l'échelle des atomes et des particules subatomiques, où les lois classiques ne s'appliquent plus ? → La physique quantique. Deux atomes : à gauche l'image classique, des électrons sur des orbites comme des planètes ; à droite l'atome quantique, un noyau dans un nuage d'électrons. */
import { borne, dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "quantiquenuage";

// L'atome classique, à gauche : trois orbites inclinées, un électron sur chacune.
const GX = 92, GY = 112, RX = 62, RY = 18;
const ORBITES = [0, Math.PI / 3, (2 * Math.PI) / 3];
const PHASES = [0.6, 2.4, 4.4];
const surOrbite = (o: number, phi: number): [number, number] => {
  const [ex, ey] = [RX * Math.cos(phi), RY * Math.sin(phi)];
  const a = ORBITES[o];
  return [GX + ex * Math.cos(a) - ey * Math.sin(a), GY + ex * Math.sin(a) + ey * Math.cos(a)];
};
const ELECTRONS = ORBITES.map((_, o) => surOrbite(o, PHASES[o]));
// L'atome quantique, à droite.
const DX = 266, DY = 112, NUAGE = 66;

export const dessin: Dessin = (P) => {
  // Le noyau classique.
  P.etape("goutte");
  P.disque(GX, GY, 6, { d: 1.2, r: 0.75, c: "gris" });

  // Ce qui ne tient plus : les électrons qui tournent comme des planètes.
  P.etape("faux");
  ORBITES.forEach((_, o) => {
    P.trace(Array.from({ length: 60 }, (_, j) => surOrbite(o, (2 * Math.PI * j) / 60)), { ferme: true, pas: 2.6, r: 0.6, c: "gris", t0: 0, t1: 0.25 });
    P.bille(...ELECTRONS[o], 4.2, "gris", 0.25);
  });
  P.texte(GX, 210, "classique", { police: "sans", gras: true, taille: 15, c: "gris" });

  // Le noyau, à l'échelle de l'atome quantique.
  P.etape("goutte");
  P.disque(DX, DY, 6, { d: 1.2, r: 0.75, c: "encre" });

  // La réponse : l'électron n'est plus un point sur un rail, mais un nuage, dense près du noyau.
  P.etape("carillon");
  P.semer((x, y) => dist(x, y, DX, DY) < NUAGE && dist(x, y, DX, DY) > 8, [DX - NUAGE, DY - NUAGE, DX + NUAGE, DY + NUAGE], {
    d: 1.5,
    r: (x, y) => 0.45 + 0.4 * borne(1 - dist(x, y, DX, DY) / NUAGE),
    c: "violet",
    proba: (x, y) => 0.05 + 0.95 * Math.exp(-dist(x, y, DX, DY) / 20),
    t: (x, y) => (0.4 * dist(x, y, DX, DY)) / NUAGE,
  });
  P.texte(DX, 210, "quantique", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// À gauche, chaque électron file sur son orbite ; à droite, le nuage respire.
const ETAPE_FAUX = 2;
export const vie: Vie = vies.selon(
  [
    (p) => p.e === ETAPE_FAUX && ELECTRONS.some(([x, y]) => dist(p.x, p.y, x, y) < 4.6),
    (p, _i, t) => {
      const o = ELECTRONS.findIndex(([x, y]) => dist(p.x, p.y, x, y) < 4.6);
      const [x0, y0] = ELECTRONS[o];
      const [x1, y1] = surOrbite(o, PHASES[o] + t * (0.9 + 0.25 * o));
      return [x1 - x0, y1 - y0, 1, 1];
    },
  ],
  [(p) => p.c === "violet", vies.respire(DX, DY, { ampl: 0.05, v: 1.4 })],
);
