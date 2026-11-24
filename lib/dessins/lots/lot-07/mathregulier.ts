/* e9e288c0-d3c0-49d7-b5ad-12a979301cae — Comment appelle-t-on un polygone dont tous les côtés et tous les angles sont égaux entre eux ? → Un polygone régulier. Un triangle équilatéral puis un carré, de même côté, se tracent côté par côté, chaque côté marqué du même trait d'égalité et chaque angle du même arc. */
import { boite, dansPoly, distBord, poly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau, Pt } from "@/lib/dessins/planche";
export const nom = "mathregulier";
const COTE = 100;
const CT: [number, number] = [98, 139], CC: [number, number] = [258, 118];
// Le triangle, pointe en haut (rayon = côté / √3) ; le carré, posé à plat (rayon = côté / √2).
const TRI = poly(3, CT[0], CT[1], COTE / Math.sqrt(3), -Math.PI / 2);
const CAR = poly(4, CC[0], CC[1], COTE / Math.SQRT2, Math.PI / 4);
// Le dedans, clairsemé, posé avec le dernier côté.
const dedans = (P: Pinceau, pts: Pt[]) => P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 5.5, r: 0.6, c: "pale", proba: (x, y) => (distBord(x, y, pts) > 4 ? 0.8 : 0), t0: 0.2, t1: 0.4 });
const cotes = (P: Pinceau, pts: Pt[], sons: ("goutte" | "carillon")[]) =>
  pts.forEach((A, k) => {
    const B = pts[(k + 1) % pts.length];
    P.etape(sons[k]);
    P.ligne(A[0], A[1], B[0], B[1], { pas: 2.2, r: 1.15, c: "encre", t0: 0, t1: 0.22 });
    // Le trait d'égalité, au milieu du côté.
    const [mx, my] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
    P.ligne(mx - nx * 7, my - ny * 7, mx + nx * 7, my + ny * 7, { pas: 1.6, r: 0.85, c: "rose", t0: 0.22, t1: 0.26 });
    // L'arc de l'angle, au coin d'arrivée.
    const C = pts[(k + 2) % pts.length];
    const a1 = Math.atan2(A[1] - B[1], A[0] - B[0]), a2 = Math.atan2(C[1] - B[1], C[0] - B[0]);
    let da = a2 - a1;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let j = 0; j <= 10; j++) {
      const a = a1 + (da * j) / 10;
      P.point(B[0] + 14 * Math.cos(a), B[1] + 14 * Math.sin(a), 0.85, "rose", 0.26);
    }
  });
export const dessin: Dessin = (P) => {
  cotes(P, TRI, ["goutte", "goutte", "goutte"]);
  dedans(P, TRI);
  P.texte(CT[0], CT[1] + 6, "3", { police: "titre", taille: 22, c: "gris" });
  cotes(P, CAR, ["goutte", "goutte", "goutte", "carillon"]);
  dedans(P, CAR);
  P.texte(CC[0], CC[1] + 2, "4", { police: "titre", taille: 22, c: "gris" });
};
// Une lueur fait le tour de chaque polygone : tous ses côtés se valent.
export const vie: Vie = (p, _i, t) => {
  const [cx, cy] = p.x < 178 ? CT : CC;
  const a = Math.atan2(p.y - cy, p.x - cx) / (2 * Math.PI) + 0.5;
  let u = (a - t * 0.25) % 1;
  if (u < 0) u += 1;
  return [0, 0, 1 + 0.6 * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.004), 1];
};
