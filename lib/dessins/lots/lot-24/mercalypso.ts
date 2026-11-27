/* 5dc6d2b4-7869-457e-9ef6-16b5234f7fe5 — Laquelle de ces mers bordant l'Europe est la plus profonde, avec plus de 5 000 mètres en son point le plus bas ? → Mer Méditerranée. Une coupe du fond au large du Péloponnèse : cinq paliers de 1 000 m s'ajoutent un à un, seule la fosse Calypso passe le cinquième, et le fond s'allume à 5 100 m. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mercalypso";

const SURF = 30;
const K = 0.034; // pixels par mètre : 5 000 m font 170 px
const yDe = (m: number) => SURF + m * K;
// Le fond, d'ouest en est : la fosse, puis la pente qui remonte vers la côte du Péloponnèse.
const PROFIL: [number, number][] = [
  [14, 3300], [60, 3600], [110, 4100], [146, 4750], [164, 5150], [176, 5150], [196, 4600], [232, 3200], [272, 1700], [304, 600], [322, 0],
];
const COTE = 322;
const fond = (x: number) => {
  if (x <= PROFIL[0][0]) return PROFIL[0][1];
  for (let k = 1; k < PROFIL.length; k++) {
    const [x0, m0] = PROFIL[k - 1];
    const [x1, m1] = PROFIL[k];
    if (x <= x1) return m0 + ((m1 - m0) * (x - x0)) / (x1 - x0);
  }
  return 0;
};
const BAS = yDe(5150);
const XF = 170; // le point le plus bas

export const dessin: Dessin = (P) => {
  // Le décor : la surface de la mer, et la côte qui s'élève à l'est.
  P.ligne(14, SURF, COTE, SURF, { pas: 3, r: 0.6, c: "pale" });
  P.trace([[COTE, SURF], [334, SURF - 8], [346, SURF - 14]], { pas: 2.4, r: 0.7, c: "gris" });
  // La mer, du haut jusqu'au fond.
  P.etape("souffle");
  forme(P, (x, y) => x >= 14 && x <= COTE && y > SURF && y < yDe(fond(x)), [14, SURF, COTE, BAS + 1], "bleu", {
    d: 2.2,
    r: 0.6,
    fond: 0.18,
    t: (_x, y) => (0.3 * (y - SURF)) / (BAS - SURF),
  });
  // Le fond, en trait d'encre.
  P.etape("goutte");
  for (let x = 14; x <= COTE; x += 1.6) P.point(x, yDe(fond(x)) + 1, 1.05, "encre", (0.2 * (x - 14)) / (COTE - 14));
  // Cinq paliers de 1 000 m : chacun ne court que là où il reste de l'eau.
  for (let k = 1; k <= 5; k++) {
    P.etape("tic");
    const m = k * 1000;
    for (let x = 16; x <= COTE; x += 4) if (fond(x) > m + 60) P.point(x, yDe(m), 0.75, "gris");
    P.ligne(4, yDe(m), 10, yDe(m), { pas: 2, r: 0.9, c: "gris" });
  }
  // Le fond de la fosse : plus de 5 100 m.
  P.etape("carillon");
  P.disque(XF, BAS - 4, 3.2, { d: 0.9, r: 0.7, c: "rose" });
  for (let x = XF + 8; x <= 222; x += 3) P.point(x, BAS - 4, 0.8, "rose", (0.15 * (x - XF)) / 50);
  P.texte(228, BAS - 4, "5 100 m", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "left" });
  P.texte(92, 220, "fosse Calypso", { police: "sans", gras: true, taille: 13, c: "encre" });
};

// La surface ondule ; au fond, le point rose bat comme un sonar.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0 && p.y <= SURF + 0.1) return [0, 1.2 * Math.sin(t * 1.6 - p.x * 0.05), 1, 1];
  if (p.e === 9 && Math.hypot(p.x - XF, p.y - (BAS - 4)) < 4) return [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 2.4)) ** 3, 1];
  return [0, 0, 1, 1];
};
