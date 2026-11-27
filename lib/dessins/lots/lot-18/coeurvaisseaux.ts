/* b34a07bc-72c5-40f8-9f00-21212276998f — Quel est l'organe central du système circulatoire humain ? → Le cœur. Une seule pompe et une seule boucle : les vaisseaux partent du cœur, font deux fois et demie le tour de la Terre (près de 100 000 km contre 40 000) et y reviennent. */
import { aplat, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "coeurvaisseaux";

// Le cœur, à gauche.
const HX = 62, HY = 112, HK = 1.7;
const COEUR: [number, number][] = Array.from({ length: 48 }, (_, k): [number, number] => {
  const a = (2 * Math.PI * k) / 48;
  return [HX + HK * 16 * Math.sin(a) ** 3, HY - HK * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
});
// La Terre, à droite, et la spirale des vaisseaux qui l'enroule : deux tours et demi.
const GX = 236, GY = 118, GR = 60;
const RC = 72, APLAT = 0.3, Y0 = 66, MONTE = 112 / (5 * Math.PI);
const spire = (th: number): [number, number] => [GX + RC * Math.cos(th), Y0 + MONTE * (th - Math.PI) + RC * APLAT * Math.sin(th)];
const DUREE = 0.32;

/** Un bout de spirale, de th0 à th1 : derrière la Terre, il se cache. */
function bout(P: Pinceau, th0: number, th1: number) {
  const n = Math.round((th1 - th0) * 30);
  for (let i = 0; i <= n; i++) {
    const th = th0 + ((th1 - th0) * i) / n;
    const [x, y] = spire(th);
    const derriere = Math.sin(th) < 0 && (x - GX) ** 2 + (y - GY) ** 2 < (GR + 1) ** 2;
    if (derriere) continue;
    P.point(x, y, Math.sin(th) > 0 ? 1.05 : 0.75, "rouge", (DUREE * i) / n);
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : la Terre, un globe pâle avec son équateur et un méridien.
  P.cercle(GX, GY, GR, { pas: 2.2, r: 0.75, c: "bleu" });
  for (let k = 0; k < 90; k++) {
    const a = (2 * Math.PI * k) / 90;
    P.point(GX + GR * Math.cos(a), GY + GR * 0.28 * Math.sin(a), 0.5, "pale");
    P.point(GX + GR * 0.42 * Math.sin(a), GY + GR * Math.cos(a), 0.5, "pale");
  }
  // Le cœur.
  P.etape("souffle");
  aplat(P, COEUR, "rose", { d: 1.4, r: 0.8, fond: 0.35, bord: 3 });
  // Les vaisseaux partent du cœur et enroulent la Terre : un tour, deux tours, la moitié d'un troisième.
  P.etape("goutte");
  const [sx, sy] = spire(Math.PI);
  const ALLER: [number, number][] = Array.from({ length: 31 }, (_, k): [number, number] => {
    const u = k / 30;
    const a = 1 - u;
    return [a * a * (HX + 14) + 2 * a * u * (HX + 24) + u * u * sx, a * a * (HY - 26) + 2 * a * u * (sy - 4) + u * u * sy];
  });
  P.trace(ALLER, { pas: 2.4, r: 1, c: "rouge", t0: 0, t1: 0.12 });
  bout(P, Math.PI, 3 * Math.PI);
  P.etape("goutte");
  bout(P, 3 * Math.PI, 5 * Math.PI);
  P.etape("goutte");
  bout(P, 5 * Math.PI, 6 * Math.PI);
  // Et ils reviennent au cœur : une seule boucle, une seule pompe.
  P.etape("carillon");
  const [ex, ey] = spire(6 * Math.PI);
  // Une courbe douce sous la Terre, de la fin de la spirale à la pointe du cœur.
  const RETOUR: [number, number][] = Array.from({ length: 41 }, (_, k): [number, number] => {
    const u = k / 40;
    const a = 1 - u;
    return [a * a * a * ex + 3 * a * a * u * (ex + 14) + 3 * a * u * u * HX + u * u * u * HX, a * a * a * ey + 3 * a * a * u * 226 + 3 * a * u * u * 226 + u * u * u * (HY + 27)];
  });
  P.trace(RETOUR, { pas: 2.4, r: 1, c: "rouge", t0: 0, t1: DUREE });
  P.texte(GX + 4, 18, "100 000 km", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le cœur bat, et une onde de sang court le long des vaisseaux.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) {
    const u = (t * 1.2) % 1;
    const s = 0.07 * Math.exp(-((u - 0.12) ** 2) / 0.004) + 0.04 * Math.exp(-((u - 0.32) ** 2) / 0.004);
    return [(p.x - HX) * s, (p.y - HY) * s, 1, 1];
  }
  if (p.e >= 2) {
    const s = p.e - 2 + p.dt / DUREE;
    let u = (s - t * 0.9) % 4;
    if (u < 0) u += 4;
    return [0, 0, 1 + 0.8 * Math.exp(-(Math.min(u, 4 - u) ** 2) / 0.01), 1];
  }
  return [0, 0, 1, 1];
};
