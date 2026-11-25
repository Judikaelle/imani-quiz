/* 0ddbb574-8932-4cd5-bcef-b472e9427aba — Quel théorème de géométrie, attribué à un astronome grec du IIe siècle, énonce que dans un quadrilatère inscrit dans un cercle, le produit des longueurs des deux diagonales est égal à la somme des produits des longueurs des côtés opposés ? → Le théorème de Ptolémée. Un quadrilatère inscrit : ses côtés opposés deux à deux en bleu et en vert, ses diagonales en rose ; à côté, la colonne rose (produit des diagonales) monte exactement à la hauteur des deux blocs bleu et vert empilés (produits des côtés opposés), calculés sur la figure. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "ptolemeecordes";

const CX = 112, CY = 120, R = 92;
// Quatre sommets sur le cercle, à des angles quelconques : un quadrilatère sans symétrie.
const SOMMETS: [number, number][] = [200, 250, 345, 110].map((deg): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [CX + R * Math.cos(a), CY + R * Math.sin(a)];
});
const [A, Bs, C, D] = SOMMETS;
const lg = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// Les trois produits, mesurés sur la figure elle-même.
const BLEU = lg(A, Bs) * lg(C, D);
const VERT = lg(Bs, C) * lg(D, A);
const ROSE = lg(A, C) * lg(Bs, D);
const SOL = 212, ECHELLE = 168 / ROSE, LARG = 30;
const XR = 262, XS = 318;
const hB = BLEU * ECHELLE, hV = VERT * ECHELLE, hR = ROSE * ECHELLE;

const segment = (p: [number, number], q: [number, number], c: Couleur) => (P: Parameters<Dessin>[0]) =>
  P.ligne(p[0], p[1], q[0], q[1], { pas: 2, r: 1, c, t0: 0, t1: 0.2 });

export const dessin: Dessin = (P) => {
  // Le décor : le cercle, et le sol des colonnes.
  P.cercle(CX, CY, R, { pas: 3, r: 0.6, c: "gris" });
  P.ligne(XR - 24, SOL + 3, XS + 24, SOL + 3, { pas: 3.4, r: 0.6, c: "pale" });
  // Les quatre sommets, sur le cercle.
  P.etape("goutte");
  SOMMETS.forEach(([x, y]) => P.bille(x, y, 3.6, "encre", 0));
  // Deux côtés opposés en bleu, et leur produit.
  P.etape("souffle");
  segment(A, Bs, "bleu")(P);
  segment(C, D, "bleu")(P);
  aplat(P, rect(XS - LARG / 2, SOL - hB, XS + LARG / 2, SOL), "bleu", { d: 1.6, fond: 0.25, bord: 2.5 });
  // Les deux autres, en vert, et leur produit, posé dessus.
  P.etape("souffle");
  segment(Bs, C, "vert")(P);
  segment(D, A, "vert")(P);
  aplat(P, rect(XS - LARG / 2, SOL - hB - hV, XS + LARG / 2, SOL - hB - 2), "vert", { d: 1.6, fond: 0.25, bord: 2.5 });
  // Les deux diagonales.
  P.etape("goutte");
  segment(A, C, "rose")(P);
  segment(Bs, D, "rose")(P);
  // Leur produit : exactement la même hauteur.
  P.etape("carillon");
  aplat(P, rect(XR - LARG / 2, SOL - hR, XR + LARG / 2, SOL), "rose", { d: 1.6, fond: 0.25, bord: 2.5 });
  P.ligne(XR - 22, SOL - hR, XS + 22, SOL - hR, { pas: 3, r: 0.6, c: "rose" });
  P.texte((XR + XS) / 2, SOL - hR / 2 + 8, "=", { police: "titre", taille: 26, c: "encre" });
};

// Bleu, puis vert, puis rose : chaque paire s'allume avec sa colonne, à tour de rôle.
const TOUR: Couleur[] = ["bleu", "vert", "rose"];
export const vie: Vie = (p, _i, t) => (p.c === TOUR[Math.floor(t * 0.9) % 3] ? [0, 0, 1.35, 1] : [0, 0, 1, 1]);
