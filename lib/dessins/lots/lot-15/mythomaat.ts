/* 2f0eae38-f66f-4b31-a889-9b37ad18a3d9 — Quelle déesse égyptienne, personnification de la vérité et de l'ordre cosmique, est représentée par une plume que l'on pesait face au cœur des défunts lors du jugement de l'au-delà ? → Maât. La balance de la pesée : le cœur se pose sur un plateau, la plume de Maât sur l'autre, et le fléau reste droit. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "mythomaat";

// Le pivot, le fléau et ses deux bras.
const PX = 180, PY = 62, BRAS = 92;
// Les plateaux : leur centre, leur demi-largeur.
const YP = 158, LP = 32;
const XG = PX - BRAS, XD = PX + BRAS;
const SOL = 214;

// Un plateau : une coupe peu profonde, sous ses deux cordes.
function plateau(P: Pinceau, x: number) {
  P.ligne(x, PY + 3, x - LP + 2, YP, { pas: 2.2, r: 0.6, c: "encre", t0: 0.1, t1: 0.25 });
  P.ligne(x, PY + 3, x + LP - 2, YP, { pas: 2.2, r: 0.6, c: "encre", t0: 0.1, t1: 0.25 });
  forme(P, (px, py) => py >= YP && ((px - x) / LP) ** 2 + ((py - YP) / 8) ** 2 <= 1, [x - LP, YP, x + LP, YP + 8], "encre", { d: 1.1, r: 0.7, t0: 0.25, t1: 0.35 });
}

// Le cœur, la pointe en bas, posé sur le plateau de droite.
const CX = XD, CY = YP - 15, CS = 14;
const COEUR = (x: number, y: number) => {
  const u = (x - CX) / CS, v = -(y - CY) / CS;
  return (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0;
};

// La plume d'autruche, debout sur le plateau de gauche, la pointe recourbée.
const BASE = YP - 1, HAUT = 58;
const axe = (s: number) => XG - 2 + 11 * s ** 3;
const PLUME = (x: number, y: number) => {
  const s = (BASE - y) / HAUT;
  if (s < 0 || s > 1) return false;
  if (s < 0.12) return Math.abs(x - axe(s)) < 1;
  const w = 8 * Math.sin((Math.PI * (s - 0.12)) / 0.88) ** 0.55 * (1 - 0.25 * s);
  return Math.abs(x - axe(s)) < w;
};

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(70, SOL + 2, 290, SOL + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // La balance : le pied, le pivot, le fléau, les deux plateaux.
  P.etape("souffle");
  P.semer((x, y) => y >= PY + 6 && y <= SOL - 6 && Math.abs(x - PX) <= 2.6, [PX - 3, PY + 6, PX + 3, SOL - 6], { d: 1.1, r: 0.75, c: "encre", t0: 0, t1: 0.1 });
  forme(P, (x, y) => y >= SOL - 8 && y <= SOL && Math.abs(x - PX) <= 22 - (SOL - y) * 1.2, [PX - 22, SOL - 8, PX + 22, SOL], "encre", { d: 1.1, r: 0.75, t0: 0, t1: 0.1 });
  P.disque(PX, PY, 4.5, { d: 1, r: 0.75, c: "encre", t0: 0.1, t1: 0.15 });
  P.semer((x, y) => Math.abs(y - PY) <= 2 && Math.abs(x - PX) <= BRAS + 3 && Math.hypot(x - PX, y - PY) > 5, [PX - BRAS - 3, PY - 2, PX + BRAS + 3, PY + 2], { d: 1.1, r: 0.75, c: "encre", t0: 0.1, t1: 0.2 });
  plateau(P, XG);
  plateau(P, XD);
  // Le cœur du défunt, sur un plateau.
  P.etape("goutte");
  forme(P, COEUR, [CX - CS * 1.2, CY - CS * 1.1, CX + CS * 1.2, CY + CS * 1.1], "rouge", { d: 1.2, r: 0.75, fond: 0.35 });
  P.texte(XD, YP + 26, "cœur", { police: "sans", gras: true, taille: 16, c: "encre" });
  // La plume de Maât, sur l'autre : le fléau reste droit.
  P.etape("carillon");
  forme(P, PLUME, [XG - 12, BASE - HAUT, XG + 16, BASE], "rose", { d: 1.1, r: 0.7, fond: 0.4, t: (_x, y) => (0.3 * (BASE - y)) / HAUT });
  P.trace(Array.from({ length: 20 }, (_, k): [number, number] => { const s = k / 19; return [axe(s), BASE - HAUT * s]; }), { pas: 1.5, r: 0.75, c: "rose", t0: 0, t1: 0.3 });
  P.texte(XG, YP + 26, "Maât", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// Le fléau oscille à peine autour de l'équilibre ; les plateaux, pendus à ses bouts, montent et descendent avec lui.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0) return [0, 0, 1, 1];
  const a = 0.035 * Math.sin(t * 1.1);
  // Le pied et le pivot ne bougent pas.
  if (p.e === 1 && Math.abs(p.x - PX) <= 23 && (p.y > PY + 5 || Math.hypot(p.x - PX, p.y - PY) <= 5)) return [0, 0, 1, 1];
  const dx = p.x - PX, dy = p.y - PY;
  // Le fléau tourne.
  if (p.e === 1 && Math.abs(dy) <= 2.5) return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  // Le reste suit le bout de son bras.
  const s = p.x < PX ? -1 : 1;
  return [s * BRAS * (Math.cos(a) - 1), s * BRAS * Math.sin(a), 1, 1];
};
