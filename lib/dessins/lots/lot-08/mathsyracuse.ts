/* 0611625b-a1bc-4089-975b-9adb293f98ac — Comment appelle-t-on la conjecture non résolue selon laquelle, en appliquant répétitivement la règle « diviser par deux si pair, multiplier par trois et ajouter un si impair » à n'importe quel entier strictement positif de départ, on finit toujours par atteindre 1 ? → La conjecture de Syracuse. Le vol du grêlon parti de 27, un point par terme (hauteur en échelle logarithmique) : il monte et redescend jusqu'à 9 232, puis retombe à 1 au carillon. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mathsyracuse";
// La suite partie de 27, calculée et non recopiée : 112 termes, de 27 à 1.
const SUITE: number[] = [27];
while (SUITE[SUITE.length - 1] !== 1) {
  const n = SUITE[SUITE.length - 1];
  SUITE.push(n % 2 ? 3 * n + 1 : n / 2);
}
const MAX = Math.max(...SUITE);
const X0 = 26, X1 = 318, BAS = 206, HAUT = 34;
const place = (k: number): [number, number] => [X0 + ((X1 - X0) * k) / (SUITE.length - 1), BAS - ((BAS - HAUT) * Math.log(SUITE[k])) / Math.log(MAX)];
const SOMMET = SUITE.indexOf(MAX);
export const dessin: Dessin = (P) => {
  // Le décor : le sol, là où vaut 1.
  P.ligne(X0 - 8, BAS + 6, X1 + 8, BAS + 6, { pas: 3.4, r: 0.6, c: "pale" });
  // Un terme par étape : le grêlon monte, redescend, remonte.
  SUITE.forEach((_, k) => {
    const dernier = k === SUITE.length - 1;
    P.etape(dernier ? "carillon" : "tic");
    const [x, y] = place(k);
    if (k > 0) {
      const [a, b] = place(k - 1);
      P.ligne(a, b, x, y, { pas: 2.2, r: 0.4, c: "gris" });
    }
    P.bille(x, y, dernier ? 4.5 : k === 0 || k === SOMMET ? 3 : 1.9, dernier ? "rose" : "encre", 0);
    if (k === 0) P.texte(x + 2, y + 17, "27", { police: "titre", taille: 18, c: "encre" });
    if (k === SOMMET) P.texte(x, y - 13, "9 232", { police: "sans", gras: true, taille: 13, c: "gris" });
    if (dernier) P.texte(x + 17, y - 1, "1", { police: "titre", taille: 30, c: "rose" });
  });
};
// Le grêlon refait son vol : une lueur court le long de la suite, de 27 jusqu'à 1.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0) return [0, 0, 1, 1];
  const u = p.x - (((t * 70) % 400) - 30);
  return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 120), 1];
};
