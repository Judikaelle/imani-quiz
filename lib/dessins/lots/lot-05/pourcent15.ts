/* 95b78719-5516-425a-8e9c-e429881eb81a — Combien font 15 % de 200 ? → 30. Deux cents points en vingt colonnes de dix : deux colonnes (10 %, 20) puis une demi de plus (5 %, 10) s'allument en rose, trente. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "pourcent15";
const X0 = 46, DX = 14, Y0 = 30, DY = 14;
const place = (c: number, r: number): [number, number] => [X0 + c * DX, Y0 + r * DY];
export const dessin: Dessin = (P) => {
  // Le décor : les deux cents, pâles.
  for (let c = 0; c < 20; c++) for (let r = 0; r < 10; r++) P.point(...place(c, r), 2.3, "pale");
  // 10 % : deux colonnes, vingt points.
  P.etape("goutte");
  for (let c = 0; c < 2; c++) for (let r = 0; r < 10; r++) P.point(...place(c, r), 3, "rose", (c * 10 + r) * 0.012);
  // 5 % : la moitié, une colonne, dix points.
  P.etape("carillon");
  for (let r = 0; r < 10; r++) P.point(...place(2, r), 3, "rose", r * 0.012);
  P.texte(X0 + DX, 202, "30", { police: "titre", taille: 34, c: "rose" });
  P.texte(X0 + 3 * DX, 196, "sur 200", { aligne: "left", police: "sans", gras: true, taille: 15, c: "gris" });
};
// Les deux paquets — les 10 % puis les 5 % — s'allument tour à tour.
export const vie: Vie = vies.tour([[X0 + DX / 2, Y0 + 4.5 * DY], [X0 + 2 * DX, Y0 + 4.5 * DY]], { filtre: (p) => p.c === "rose", v: 1.1, ampl: 1.25 });
