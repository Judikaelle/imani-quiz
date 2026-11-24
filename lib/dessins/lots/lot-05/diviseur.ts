/* a1e84daa-53e8-469c-8cc6-ff9b2b93789f — Comment appelle-t-on un entier par lequel un autre se partage exactement, sans reste ? → Un diviseur. Dix points rangés sans reste en rangées de 1, 2, 5 et 10 : les quatre diviseurs de 10. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "diviseur";
const S = 13, BAS = 166;
// Les rangées de d points : 10 / d rangées. Le coin gauche de chaque paquet.
const PAQUETS: ReadonlyArray<readonly [number, number]> = [[1, 40], [2, 84], [5, 140], [10, 222]];
const centre = ([d, x]: readonly [number, number]): [number, number] => [x + ((d - 1) * S) / 2, BAS - ((10 / d - 1) * S) / 2];
const stade = (xa: number, xb: number, y: number, R = 5.6): [number, number][] => [
  ...Array.from({ length: 9 }, (_, k): [number, number] => { const a = Math.PI / 2 + (k * Math.PI) / 8; return [xa + R * Math.cos(a), y + R * Math.sin(a)]; }),
  ...Array.from({ length: 9 }, (_, k): [number, number] => { const a = -Math.PI / 2 + (k * Math.PI) / 8; return [xb + R * Math.cos(a), y + R * Math.sin(a)]; }),
];
export const dessin: Dessin = (P) => {
  P.ligne(24, BAS + 14, 336, BAS + 14, { pas: 3.4, r: 0.6, c: "pale" });
  PAQUETS.forEach(([d, x], k) => {
    P.etape(k === 3 ? "carillon" : "goutte");
    let n = 0;
    for (let r = 0; r < 10 / d; r++) {
      // Chaque rangée de d, pleine : un paquet entouré, sans reste.
      P.trace(stade(x, x + (d - 1) * S, BAS - r * S), { ferme: true, pas: 1.9, r: 0.5, c: "gris", t0: 0.02 * n, t1: 0.02 * n + 0.1 });
      for (let c = 0; c < d; c++) P.point(x + c * S, BAS - r * S, 3, "encre", 0.02 * n++);
    }
    P.texte(centre([d, x])[0], BAS + 38, String(d), { police: "titre", taille: 26, c: "rose" });
  });
};
// Les quatre partages s'allument tour à tour.
export const vie: Vie = vies.tour(PAQUETS.map(centre), { filtre: (p) => p.c === "encre", v: 1.4, ampl: 1.35 });
