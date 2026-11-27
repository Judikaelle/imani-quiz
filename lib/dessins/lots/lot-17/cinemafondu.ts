/* d982b217-2399-4e66-9ef3-6406f0d303e4 — Comment appelle-t-on la transition qui superpose progressivement la fin d'un plan à l'ouverture du suivant, souvent utilisée pour suggérer l'écoulement du temps ? → Le fondu enchaîné. Trois images d'une pellicule : le soleil, la lune, et entre les deux l'image où les deux se superposent, à moitié chacune — qui, une fois posée, fait passer l'une à l'autre. */
import { dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "cinemafondu";

// La pellicule : trois images, entre deux rangées de perforations.
const HAUT = 58, BAS = 172, YC = (HAUT + BAS) / 2;
const IMAGES = [30, 135, 240].map((x0) => [x0, x0 + 90] as const);
const centre = (k: number) => (IMAGES[k][0] + IMAGES[k][1]) / 2;

// Le soleil : un disque et ses huit rayons. `part` éclaircit, pour le fondu.
function soleil(P: Pinceau, cx: number, part: number) {
  P.disque(cx, YC, 17, { d: 1.2, r: (x, y) => (dist(x, y, cx, YC) > 14.5 ? 0.85 : 0.6), c: (x, y) => (dist(x, y, cx, YC) > 12 ? "orange" : "jaune"), proba: () => part, t0: 0, t1: 0.2 });
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    P.ligne(cx + 23 * Math.cos(a), YC + 23 * Math.sin(a), cx + 34 * Math.cos(a), YC + 34 * Math.sin(a), { pas: 1.6 / part, r: 0.75, c: "orange", t0: 0.15, t1: 0.25 });
  }
}
// La lune : un croissant, le disque moins un disque décalé.
function lune(P: Pinceau, cx: number, part: number) {
  P.semer((x, y) => dist(x, y, cx, YC) <= 26 && dist(x, y, cx + 13, YC - 7) > 22, [cx - 26, YC - 26, cx + 26, YC + 26], {
    d: 1.1,
    r: (x, y) => (dist(x, y, cx, YC) > 23.5 || dist(x, y, cx + 13, YC - 7) < 24.5 ? 0.85 : 0.6),
    c: "indigo",
    proba: () => part,
    t0: 0,
    t1: 0.2,
  });
}
function cadre(P: Pinceau, k: number, c: "encre" | "rose") {
  const [a, b] = IMAGES[k];
  P.trace([[a, HAUT], [b, HAUT], [b, BAS], [a, BAS]], { ferme: true, pas: 1.8, r: 0.85, c, t0: 0, t1: 0.15 });
}

export const dessin: Dessin = (P) => {
  // Le décor : la bande de film et ses perforations.
  for (const y of [HAUT - 13, BAS + 13])
    for (let x = 24; x < 336; x += 16) P.trace([[x, y - 4], [x + 7, y - 4], [x + 7, y + 4], [x, y + 4]], { ferme: true, pas: 1.8, r: 0.55, c: "gris" });
  for (const y of [HAUT - 24, BAS + 24]) P.ligne(16, y, 344, y, { pas: 3.4, r: 0.6, c: "gris" });
  // La première image : le soleil.
  P.etape("goutte");
  cadre(P, 0, "encre");
  soleil(P, centre(0), 1);
  // La dernière : la lune.
  P.etape("goutte");
  cadre(P, 2, "encre");
  lune(P, centre(2), 1);
  // Entre les deux, le fondu enchaîné : les deux à la fois, chacune à moitié.
  P.etape("carillon");
  cadre(P, 1, "rose");
  soleil(P, centre(1), 0.45);
  lune(P, centre(1), 0.5);
  P.texte(180, 222, "fondu enchaîné", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Dans l'image du milieu, le soleil s'efface pendant que la lune apparaît, et retour.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 3 || p.x < IMAGES[1][0] + 2 || p.x > IMAGES[1][1] - 2 || p.y < HAUT + 2 || p.y > BAS - 2) return [0, 0, 1, 1];
  const u = 0.5 + 0.5 * Math.sin(t * 1.1);
  return [0, 0, 1, p.c === "indigo" ? 0.15 + 0.85 * u : 1 - 0.85 * u];
};
