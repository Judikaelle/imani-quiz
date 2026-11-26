/* 0ce8a641-ab2d-461b-835f-09f6453f100b — En 1929, Louis de Broglie reçoit le prix Nobel de physique pour quelle découverte théorique ? → La nature ondulatoire des électrons. Un électron file sur son axe, puis l'onde qui lui est associée l'enveloppe : la particule et son onde, d'un seul tenant. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physiquebroglie";

// L'axe de la course, et l'électron en son milieu.
const AXE = 120, XE = 180, RE = 12;
// L'onde : un paquet, qui passe par l'électron et s'éteint de part et d'autre.
const AMPL = 56, LARGE = 78, LONGUEUR = 30;
const yOnde = (x: number) => AXE - AMPL * Math.exp(-(((x - XE) / LARGE) ** 2)) * Math.sin((2 * Math.PI * (x - XE)) / LONGUEUR);
// Échantillonnée finement, puis un point tous les 1,7 le long de la courbe : les pentes raides restent pleines.
const ONDE: [number, number][] = [];
for (let x = 50; x <= 310; x += 0.1) {
  const der = ONDE.at(-1);
  if (!der || Math.hypot(x - der[0], yOnde(x) - der[1]) >= 1.7) ONDE.push([x, yOnde(x)]);
}

export const dessin: Dessin = (P) => {
  // Le décor : l'axe de la course, et sa flèche.
  P.ligne(24, AXE, 330, AXE, { pas: 3.4, r: 0.6, c: "pale" });
  P.trace([[322, AXE - 6], [332, AXE], [322, AXE + 6]], { pas: 2.4, r: 0.7, c: "pale" });
  // L'électron : un grain de matière.
  P.etape("goutte");
  P.disque(XE, AXE, RE, { d: 0.95, r: 0.85, c: "encre", t0: 0, t1: 0.1 });
  P.cercle(XE, AXE, RE, { pas: 1.4, r: 0.8, c: "encre" });
  P.texte(XE, AXE + 1, "e⁻", { police: "sans", gras: true, taille: 14, c: "pale" });
  // Son onde, qui l'accompagne : la réponse.
  P.etape("carillon");
  ONDE.forEach(([x, y], k) => {
    if (Math.hypot(x - XE, y - AXE) < RE + 3) return;
    P.point(x, y, 0.55 + 0.6 * Math.exp(-(((x - XE) / LARGE) ** 2)), "rose", (0.35 * k) / ONDE.length);
  });
  P.texte(300, AXE - 26, "onde", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// L'onde vibre sur place, ses crêtes montent et descendent ; l'électron, au milieu, ne la quitte pas.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 2) return [0, 0, 1, 1];
  return [0, (p.y - AXE) * 0.14 * Math.sin(t * 2.6), 1, 1];
};
