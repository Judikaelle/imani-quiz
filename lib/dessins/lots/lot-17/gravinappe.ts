/* 9ee084f7-8049-4142-be0c-87bcae87a3a4 — Comment appelle-t-on le champ physique qui décrit l'attraction entre deux masses ? → Le champ gravitationnel. Une nappe d'espace-temps creusée par une masse, comme le dit la relativité générale : le quadrillage se courbe, l'étoile s'y pose au fond, puis une planète tourne dans le creux. */
import { sphere, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pt } from "@/lib/dessins/planche";
export const nom = "gravinappe";

// La nappe vue de biais, en anneaux : un point à la distance r du centre plonge de creux(r).
const CX = 180, CY = 82, LX = 152, LY = 54, CREUX = 112;
const creux = (r: number) => CREUX * Math.exp(-(r * r) / 0.11);
const nappe = (r: number, a: number): Pt => [CX + LX * r * Math.cos(a), CY + LY * r * Math.sin(a) + creux(r)];
const FOND = nappe(0, 0);
const ORBITE = 0.4;
const orbite = (a: number): Pt => {
  const [x, y] = nappe(ORBITE, a);
  return [x, y - 6];
};
const DEPART = 0.5;
const PLANETE = orbite(DEPART);

export const dessin: Dessin = (P) => {
  // Le décor : la nappe au loin, à plat.
  P.trace(Array.from({ length: 90 }, (_, k) => nappe(1.06, (k * 2 * Math.PI) / 90)), { ferme: true, pas: 3.2, r: 0.55, c: "pale" });
  // La nappe se creuse : ses anneaux plongent vers le centre, tenus par des rayons.
  P.etape("souffle");
  const ANNEAUX = 11;
  for (let k = 1; k <= ANNEAUX; k++) {
    const r = k / ANNEAUX;
    P.trace(Array.from({ length: 120 }, (_, j) => nappe(r, (j * 2 * Math.PI) / 120)), { ferme: true, pas: 2.6, r: 0.5 + 0.25 * r, c: "indigo", t0: 0.3 * (1 - r), t1: 0.3 * (1 - r) + 0.1 });
  }
  for (let k = 0; k < 24; k++) {
    const a = (k * 2 * Math.PI) / 24;
    P.trace(Array.from({ length: 60 }, (_, j) => nappe(1 / ANNEAUX + ((1 - 1 / ANNEAUX) * j) / 59, a)), { pas: 2.6, r: 0.55, c: "indigo", t0: 0.3, t1: 0 });
  }
  // La masse, au fond du creux.
  P.etape("goutte");
  sphere(P, FOND[0], FOND[1] - 13, 17, "jaune", "orange", { d: 1.3 });
  // Une planète, tenue sur son orbite par le creux.
  P.etape("carillon");
  for (let k = 0; k < 90; k++) {
    const [x, y] = orbite(DEPART + 0.3 + (k / 90) * 2 * Math.PI * 0.9);
    P.point(x, y, 0.6, "rose", (0.3 * k) / 90);
  }
  sphere(P, PLANETE[0], PLANETE[1] - 3, 8, "bleu", "indigo", { d: 1 });
};

// La planète fait le tour du creux ; l'étoile respire à peine.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 3 && p.c !== "rose") {
    const [x, y] = orbite(DEPART + t * 0.9);
    return [x - PLANETE[0], y - PLANETE[1], 1, 1];
  }
  if (p.e === 2) {
    const s = 0.03 * Math.sin(t * 1.6);
    return [(p.x - FOND[0]) * s, (p.y - FOND[1] + 13) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
