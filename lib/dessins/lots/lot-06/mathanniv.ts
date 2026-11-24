/* c902f34d-cecd-4f49-9996-a9674a45ea47 — Comment appelle-t-on le résultat contre-intuitif selon lequel, dans un groupe d'au moins 23 personnes, il y a plus d'une chance sur deux que deux d'entre elles soient nées le même jour de l'année ? → Le paradoxe des anniversaires. Vingt-trois personnes en cercle, comptées une à une, puis les 253 liens qui relient chaque paire : bien plus de coïncidences possibles qu'on ne croit. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mathanniv";
const CX = 200, CY = 110, R = 86, N = 23;
const GENS: [number, number][] = Array.from({ length: N }, (_, k) => {
  const a = -Math.PI / 2 + (2 * Math.PI * k) / N;
  return [CX + R * Math.cos(a), CY + R * Math.sin(a)];
});
export const dessin: Dessin = (P) => {
  // Les vingt-trois personnes, une par une.
  GENS.forEach(([x, y]) => {
    P.etape("tic");
    P.bille(x, y, 4.6, "encre", 0);
  });
  P.texte(52, CY, "23", { police: "titre", taille: 40, c: "encre" });
  // Les 253 paires : chaque personne reliée à chacune des autres.
  P.etape("carillon");
  let n = 0;
  for (let i = 0; i < N; i++)
    for (let j = i + 1; j < N; j++) {
      const [a, b] = [GENS[i], GENS[j]];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u = 6 / L; // les liens s'arrêtent au bord des billes
      const t0 = (0.4 * n++) / 253;
      P.ligne(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, b[0] - (b[0] - a[0]) * u, b[1] - (b[1] - a[1]) * u, { pas: 4.2, r: 0.36, c: "rose", t0, t1: t0 });
    }
  P.texte(CX, 222, "253 paires", { police: "sans", gras: true, taille: 16, c: "rose" });
};
// Les personnes s'allument tour à tour, autour du cercle.
export const vie: Vie = vies.tour(GENS, { filtre: (p) => p.c === "encre", v: 4, ampl: 1.5 });
