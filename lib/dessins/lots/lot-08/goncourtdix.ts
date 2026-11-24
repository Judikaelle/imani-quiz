/* 1e7daa36-fde0-4316-bfcf-8cacab447b32 — Quelle académie littéraire, née du testament d'un écrivain du XIXe siècle, réunit ses dix membres chez Drouant et décerne chaque année l'une des plus prestigieuses récompenses de langue française ? → L'Académie Goncourt. À droite, les quarante fauteuils de l'Académie française en hémicycle ; à gauche, une table de restaurant où dix couverts se posent un à un. */
import { anneau, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "goncourtdix";
// La table de Drouant, vue un peu d'en haut, et ses dix couverts.
const TX = 104, TY = 118, RX = 52, RY = 34;
const COUVERTS: [number, number][] = Array.from({ length: 10 }, (_, k) => {
  const a = -Math.PI / 2 + (2 * Math.PI * k) / 10;
  return [TX + (RX + 16) * Math.cos(a), TY + (RY + 14) * Math.sin(a)];
});
// L'hémicycle : trois rangs de 10, 13 et 17 fauteuils — quarante.
const HX = 268, HY = 160;
const FAUTEUILS: [number, number][] = [
  [10, 34],
  [13, 50],
  [17, 66],
].flatMap(([n, R]) =>
  Array.from({ length: n }, (_, k): [number, number] => {
    const a = Math.PI + (Math.PI * (k + 0.5)) / n;
    return [HX + R * Math.cos(a), HY + R * Math.sin(a)];
  }),
);
export const dessin: Dessin = (P) => {
  // Le décor : le sol de l'hémicycle.
  P.ligne(196, HY + 8, 340, HY + 8, { pas: 3.4, r: 0.6, c: "pale" });
  // Les quarante fauteuils de l'Académie française.
  P.etape("souffle");
  FAUTEUILS.forEach(([x, y]) => P.disque(x, y, 3.1, { d: 1.05, r: 0.62, c: "gris" }));
  P.texte(HX, HY - 6, "40", { police: "titre", taille: 26, c: "gris" });
  // La table de Drouant.
  P.etape("goutte");
  P.semer((x, y) => ((x - TX) / RX) ** 2 + ((y - TY) / RY) ** 2 <= 1, [TX - RX, TY - RY, TX + RX, TY + RY], {
    d: 1.5,
    r: 0.7,
    c: "orange",
    proba: (x, y) => (((x - TX) / RX) ** 2 + ((y - TY) / RY) ** 2 > 0.82 ? 1 : 0.16),
  });
  P.texte(TX, 196, "chez Drouant", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Dix couverts, un par un : une assiette, une fourchette, un couteau.
  COUVERTS.forEach(([x, y], k) => {
    const fin = k === 9;
    const c = fin ? "rose" : "encre";
    P.etape(fin ? "carillon" : "tic");
    anneau(P, x, y, 6.5, 4.6, 1.6, c, { d: 1, r: 0.6 });
    P.ligne(x - 9.5, y - 4, x - 9.5, y + 4, { pas: 1.3, r: 0.55, c });
    P.ligne(x + 9.5, y - 4, x + 9.5, y + 4, { pas: 1.3, r: 0.55, c });
    if (fin) P.texte(TX, TY + 2, "10", { police: "titre", taille: 30, c: "rose" });
  });
};
// Les couverts s'allument tour à tour autour de la table.
export const vie: Vie = vies.tour(COUVERTS, { filtre: (p) => p.e >= 3, v: 2.5, ampl: 1.6 });
