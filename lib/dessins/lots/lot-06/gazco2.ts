/* 86d3ca36-e3db-41b3-ab9b-c671e31042dc — Quel gaz est principalement responsable de l'effet de serre additionnel lié aux activités humaines ? → Le dioxyde de carbone. Cent points pour l'effet de serre additionnel : soixante-six — près des deux tiers — s'allument en rose, colonne après colonne, pour le CO₂. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "gazco2";
const X0 = 52, DX = 15, Y0 = 52, DY = 15;
const place = (c: number, r: number): [number, number] => [X0 + c * DX, Y0 + r * DY];
const CO2 = 66; // près des deux tiers (65 à 66 % selon les sources)
export const dessin: Dessin = (P) => {
  // Le décor : les cent points de l'effet de serre additionnel, pâles.
  for (let c = 0; c < 10; c++) for (let r = 0; r < 10; r++) P.point(...place(c, r), 2.4, "pale");
  // Le CO₂, colonne après colonne : six pleines, puis six points de la septième.
  for (let c = 0; c < 7; c++) {
    P.etape(c === 6 ? "carillon" : "tic");
    for (let r = 0; r < 10; r++) if (c * 10 + r < CO2) P.point(...place(c, r), 3.2, "rose", r * 0.012);
  }
  P.texte(270, 112, "CO₂", { police: "titre", taille: 44, c: "rose" });
  P.texte(270, 160, "2/3", { police: "sans", gras: true, taille: 22, c: "gris" });
};
// La chaleur passe sur le CO₂, d'une colonne à l'autre.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose", v: 40, long: 160, large: 120, ampl: 0.45 });
