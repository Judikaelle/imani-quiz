/* 8818f956-95ed-4bd7-b144-7b9cc9237f4d — Environ combien d'éléments chimiques existent à l'état naturel sur Terre ? → Environ 94. Le tableau périodique des seuls éléments naturels, de l'hydrogène (1) au plutonium (94) : 83 cases primordiales en encre, période par période, puis, une à une, les 11 qu'entretient la désintégration radioactive. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimienaturels";

const C = 17, X0 = 27, Y0 = 36, YF = Y0 + 7 * C + 9;
// La place de l'élément Z : sa colonne (1 à 18) et sa ligne ; les lanthanides et actinides en dessous.
function place(z: number): [number, number] {
  if (z === 1) return [1, 1];
  if (z === 2) return [18, 1];
  const debut = [3, 11, 19, 37, 55, 87];
  const p = debut.findLastIndex((d) => z >= d) + 2;
  const i = z - debut[p - 2];
  if (p <= 3) return [i < 2 ? i + 1 : i + 11, p];
  if (p <= 5) return [i + 1, p];
  if (i < 2) return [i + 1, p];
  if (i < 17) return [i + 1, p + 3]; // La–Lu, Ac–Lr : la ligne du bas, à partir de la colonne 3
  return [i - 13, p];
}
const coin = (z: number): [number, number] => {
  const [col, lig] = place(z);
  return [X0 + (col - 1) * C, lig <= 7 ? Y0 + (lig - 1) * C : YF + (lig - 9) * C];
};
const centre = (z: number): [number, number] => {
  const [x, y] = coin(z);
  return [x + 7, y + 7];
};
// Les onze qui ne sont pas primordiaux : la désintégration radioactive les recrée sans cesse.
const ENTRETENUS = [43, 61, 84, 85, 86, 87, 88, 89, 91, 93, 94];
const PERIODES = [1, 3, 11, 19, 37, 55, 87, 95];

export const dessin: Dessin = (P) => {
  const kase = (z: number, c: "encre" | "orange") => {
    const [x, y] = coin(z);
    // Une case : un carré de 5 × 5 grains, le bord plus marqué que le dedans.
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const bord = i === 0 || j === 0 || i === 4 || j === 4;
        P.point(x + 1 + i * 3, y + 1 + j * 3, bord ? 0.95 : 0.6, c, 0.02 * (i + j));
      }
  };
  // Les 83 primordiaux, période après période.
  for (let p = 0; p < 7; p++) {
    P.etape("souffle");
    for (let z = PERIODES[p]; z < PERIODES[p + 1]; z++) if (!ENTRETENUS.includes(z)) kase(z, "encre");
  }
  // Les onze entretenus, un par un ; le dernier est le plutonium, 94.
  ENTRETENUS.forEach((z, k) => {
    P.etape(k === 10 ? "carillon" : "tic");
    kase(z, "orange");
    if (k === 0) P.texte(X0 + 7.5 * C, Y0 + 2.45 * C, "83 + 11", { police: "sans", gras: true, taille: 14, c: "gris" });
    if (k === 10) P.texte(X0 + 7.5 * C, Y0 + 1.2 * C, "94", { police: "titre", taille: 30, c: "rose" });
  });
};

// Les onze cases radioactives s'allument tour à tour.
export const vie: Vie = vies.tour(ENTRETENUS.map(centre), { filtre: (p) => p.c === "orange", v: 3, ampl: 1.6 });
