/* 96fa620c-2cab-4829-a18c-3b3426cec39d — Dans les années 1970, quelle observation de Vera Rubin apporte une preuve déterminante de l'existence de la matière noire ? → Les étoiles en périphérie des galaxies spirales tournent bien plus vite que ne le prévoient les lois de Newton. Cinq étoiles de plus en plus loin du centre d'une galaxie spirale : les vitesses prévues raccourcissent vers le bord, les vitesses mesurées restent toutes aussi longues. */
import { borne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "cosmorubin";

// La galaxie, un peu inclinée : son centre, son rayon, son aplatissement à l'œil.
const CX = 112, CY = 176, RX = 100, INCL = 0.34;
const BAS = CY - 6;
// Cinq étoiles sur le rayon de droite, de plus en plus loin du centre, jusqu'au bord.
const RAYONS = [20, 40, 60, 80, 100];
const ETOILES = RAYONS.map((r) => CX + r);
const HAUT = 128;
// Ce que prévoit Newton pour la seule masse visible : la vitesse baisse comme 1/√r.
const PREVU = RAYONS.map((r) => HAUT * Math.sqrt(RAYONS[0] / r));
const XN = (k: number) => ETOILES[k] - 4, XR = (k: number) => ETOILES[k] + 4;

const fleche = (P: Parameters<Dessin>[0], x: number, h: number, c: "gris" | "rose", r: number) => {
  P.ligne(x, BAS, x, BAS - h, { pas: 1.9, r, c, t0: 0, t1: 0.2 });
  for (const s of [-1, 1]) P.ligne(x, BAS - h, x + 3.5 * s, BAS - h + 6, { pas: 1.5, r, c, t0: 0.2, t1: 0.25 });
};

export const dessin: Dessin = (P) => {
  // La galaxie spirale : un bulbe serré, deux bras qui s'enroulent, un disque clairsemé.
  P.etape("souffle");
  const proj = (u: number, v: number, j: number, n: number, r: number, c: "indigo" | "violet") =>
    P.point(CX + u, CY + v * INCL, r, c, 0.35 * (j / n));
  for (const b of [0, Math.PI])
    for (let j = 0; j < 260; j++) {
      const u = j / 260, rr = 14 + u * (RX - 16), a = b + 1.17 + 2.6 * Math.log(rr / 14);
      const e = (P.rng() - 0.5) * (4 + 10 * u), f = (P.rng() - 0.5) * 0.35;
      proj((rr + e) * Math.cos(a + f), (rr + e) * Math.sin(a + f), j, 260, 1.15 - 0.55 * u, "indigo");
    }
  P.semer((x, y) => ((x - CX) / RX) ** 2 + ((y - CY) / (RX * INCL)) ** 2 <= 1, [CX - RX, CY - RX * INCL, CX + RX, CY + RX * INCL], {
    d: 3.6,
    r: 0.55,
    c: "indigo",
    proba: () => 0.5,
  });
  P.semer((x, y) => ((x - CX) / 16) ** 2 + ((y - CY) / (16 * INCL + 3)) ** 2 <= 1, [CX - 16, CY - 9, CX + 16, CY + 9], {
    d: 1.1,
    r: (x) => 0.9 - 0.3 * borne(Math.abs(x - CX) / 16),
    c: "violet",
  });
  // Les cinq étoiles qu'on suit, posées sur le rayon.
  P.etape("goutte");
  ETOILES.forEach((x, k) => P.bille(x, CY, 3, "jaune", 0.05 * k));
  // Ce que prévoit Newton : de plus en plus lent vers le bord.
  P.etape("faux");
  RAYONS.forEach((_, k) => fleche(P, XN(k), PREVU[k], "gris", 0.7));
  P.texte(XR(4) + 12, BAS - PREVU[4] + 2, "Newton", { police: "sans", gras: true, taille: 14, c: "gris", aligne: "left" });
  // Ce que mesure Rubin : aussi vite au bord qu'au centre.
  RAYONS.forEach((_, k) => {
    P.etape(k === 4 ? "carillon" : "tic");
    fleche(P, XR(k), HAUT, "rose", 0.95);
    if (k === 4) P.texte(XR(4) + 12, BAS - HAUT + 4, "Rubin", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "left" });
  });
};

// La galaxie tourne dans son plan ; les flèches mesurées s'allument une à une, toutes de même longueur.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) {
    const u = p.x - CX, v = (p.y - CY) / INCL, a = t * 0.12;
    const nu = u * Math.cos(a) - v * Math.sin(a), nv = u * Math.sin(a) + v * Math.cos(a);
    return [nu - u, (nv - v) * INCL, 1, 1];
  }
  if (p.c === "rose") {
    const k = Math.round((p.x - XR(0)) / 20);
    return [0, 0, k === Math.floor(t * 2.5) % 5 ? 1.5 : 1, 1];
  }
  return [0, 0, 1, 1];
};
