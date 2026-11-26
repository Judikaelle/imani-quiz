/* 5a531890-2ba6-4f90-8dc2-fdc12f46eb08 — Quel pilote détient le record du plus grand nombre de pole positions en Formule 1, avec plus de cent poles en carrière ? → Lewis Hamilton. Une pole, un point : 68 pour Schumacher, 65 pour Senna, puis la colonne de Hamilton monte rangée par rangée jusqu'à 104. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "f1polesrecord";

// Des colonnes de huit points de large, empilées depuis la ligne de départ.
const LARG = 8, ECART = 8.6, BAS = 198, R = 2.5;
const COLONNES = [
  { x: 58, n: 104 }, // Hamilton
  { x: 148, n: 68 }, // Schumacher
  { x: 238, n: 65 }, // Senna
];
const place = (x0: number, k: number): [number, number] => [x0 + (k % LARG) * ECART, BAS - Math.floor(k / LARG) * ECART];
const haut = (n: number) => BAS - Math.floor((n - 1) / LARG) * ECART;
const milieu = (x0: number) => x0 + ((LARG - 1) * ECART) / 2;

function pole(P: Pinceau, [x, y]: [number, number], c: Couleur, dt: number) {
  P.point(x, y, R, c, dt);
}

export const dessin: Dessin = (P) => {
  // Le décor : la ligne de départ, en damier.
  for (let k = 0; k < 64; k++) P.point(44 + k * 4.4, BAS + 9 + (k % 2) * 3, 0.9, "pale");
  // Schumacher, puis Senna, d'un souffle chacun.
  for (const { x, n } of COLONNES.slice(1)) {
    P.etape("souffle");
    for (let k = 0; k < n; k++) pole(P, place(x, k), "gris", (0.3 * k) / n);
    P.texte(milieu(x), haut(n) - 16, String(n), { police: "titre", taille: 20, c: "gris" });
  }
  // Hamilton, rangée par rangée : treize rangées de huit.
  const { x, n } = COLONNES[0];
  const rangees = Math.ceil(n / LARG);
  for (let r = 0; r < rangees; r++) {
    const fin = r === rangees - 1;
    P.etape(fin ? "carillon" : "tic");
    for (let k = r * LARG; k < Math.min(n, (r + 1) * LARG); k++) pole(P, place(x, k), "rose", 0.012 * (k % LARG));
    if (r === 0) P.texte(milieu(x), BAS + 26, "Hamilton", { police: "sans", gras: true, taille: 16, c: "rose" });
    if (fin) P.texte(milieu(x), haut(n) - 18, "104", { police: "titre", taille: 26, c: "rose" });
  }
};

// Une lueur monte le long de la colonne de Hamilton, de la ligne de départ au sommet.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const u = p.y - (BAS + 20 - ((t * 55) % 160));
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 60), 1];
};
