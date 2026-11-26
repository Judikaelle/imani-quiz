/* 6e0bed8c-594a-4b8d-be75-a185bdf3fcb6 — Comment appelle-t-on, au cinéma, une scène entière filmée en un seul plan, sans aucune coupe ? → Le plan-séquence. En haut, une scène montée : cinq bouts de pellicule recollés, cinq plans ; en bas, la même longueur d'un seul tenant, sans une coupe : un seul plan. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "cinemaplanseq";

const XG = 28, XD = 332;
const HB = 40; // la hauteur d'une bande
const YH = 52, YB = 136; // le haut de chaque bande
const IMAGE = (XD - XG) / 13; // treize images de bout en bout, quatre perforations par image
// Les cinq plans de la scène montée : leurs bords, en images entières, avec une coupe entre deux.
const COUPE = IMAGE / 4; // douze images et quatre coupes : la bande du haut a la même longueur que celle du bas
const PLANS: [number, number][] = [];
{
  const longueurs = [3, 2, 4, 1, 2];
  const total = XD - XG - COUPE * (longueurs.length - 1);
  const unite = total / longueurs.reduce((a, b) => a + b, 0);
  let x = XG;
  for (const n of longueurs) {
    PLANS.push([x, x + n * unite]);
    x += n * unite + COUPE;
  }
}

/** Un morceau de pellicule : ses deux bords, ses perforations, ses images. */
function pellicule(P: Pinceau, x0: number, x1: number, y: number, c: Couleur, t0: number, t1: number) {
  const t = (x: number) => t0 + ((t1 - t0) * (x - XG)) / (XD - XG);
  for (const yy of [y, y + HB]) for (let x = x0; x <= x1; x += 1.3) P.point(x, yy, 0.8, c, t(x));
  for (let x = x0 + 2; x <= x1 - 2; x += IMAGE / 4)
    for (const yy of [y + 3, y + HB - 5]) P.trace(rect(x, yy, x + 2.2, yy + 2), { ferme: true, pas: 1, r: 0.45, c, t0: t(x), t1: t(x) });
  for (let x = x0 + 2; x + IMAGE - 4 <= x1 + 0.5; x += IMAGE) {
    P.trace(rect(x, y + 9, x + IMAGE - 4, y + HB - 9), { ferme: true, pas: 1.4, r: 0.55, c, t0: t(x), t1: t(x) });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : les deux rails sur lesquels courent les bandes.
  for (const y of [YH, YB]) P.ligne(XG - 10, y + HB / 2, XD + 10, y + HB / 2, { pas: 4, r: 0.5, c: "pale" });

  // La scène montée : cinq plans, recollés, chacun un peu de travers.
  PLANS.forEach(([x0, x1], k) => {
    P.etape("tic");
    pellicule(P, x0, x1, YH + [0, -2, 1.5, -1, 2][k], "gris", 0, 0.08);
  });
  P.texte(180, YH - 16, "5 plans", { police: "sans", gras: true, taille: 14, c: "gris" });

  // La réponse : la même scène, d'un seul tenant.
  P.etape("carillon");
  pellicule(P, XG, XD, YB, "rose", 0, 0.4);
  P.texte(180, YB + HB + 24, "1 seul plan", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// La bande d'un seul tenant défile, une lueur la parcourt ; les cinq bouts tressautent chacun de son côté.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") {
    const u = p.x - (((t * 90) % 380) - 10);
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 120), 1];
  }
  if (p.c === "gris" && p.e >= 1 && p.e <= 5) return [0, 0.8 * Math.sin(t * 2.2 + p.e * 1.7), 1, 1];
  return [0, 0, 1, 1];
};
