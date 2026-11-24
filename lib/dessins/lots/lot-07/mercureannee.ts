/* 2507e452-08fb-4a1b-9a2d-e9cec301ea3d — Quelle est la planète la plus proche du Soleil ? → Mercure. Mercure tourne tout contre le Soleil ; à côté, un point par jour terrestre : son année, 88 points, puis sa journée solaire, 176 points — deux années pleines. */
import { sphere, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mercureannee";
const SX = 50, SY = 120, SR = 24, OR = 38;
const MX = SX + OR, MY = SY;
const X0 = 112, DX = 5.3, PAR = 44, DY = 6.5;
// Une rangée de 44 jours ; l'année en fait deux, la journée solaire quatre.
const jours = (P: Parameters<Dessin>[0], n: number, y0: number, c: "gris" | "rose") => {
  for (let k = 0; k < n; k++) P.point(X0 + (k % PAR) * DX, y0 + Math.floor(k / PAR) * DY, 1.25, c, (0.5 * k) / n);
};
const YAN = 82, YJOUR = 152;
export const dessin: Dessin = (P) => {
  // Le décor : l'orbite de Mercure.
  P.cercle(SX, SY, OR, { pas: 3.4, r: 0.6, c: "pale" });
  // Le Soleil.
  P.etape("souffle");
  sphere(P, SX, SY, SR, "jaune", "orange", { d: 1.4 });
  // Mercure, tout près.
  P.etape("goutte");
  P.bille(MX, MY, 5, "gris", 0);
  // Son année : 88 jours.
  P.etape("tic");
  jours(P, 88, YAN, "gris");
  P.texte(X0 - 2, YAN - 16, "année : 88 j", { aligne: "left", police: "sans", gras: true, taille: 14, c: "gris" });
  // Sa journée solaire : 176 jours, deux années.
  P.etape("carillon");
  jours(P, 176, YJOUR, "rose");
  P.texte(X0 - 2, YJOUR - 16, "journée : 176 j", { aligne: "left", police: "sans", gras: true, taille: 14, c: "rose" });
};
// Mercure fait le tour du Soleil, et la journée se compte jour après jour.
export const vie: Vie = vies.selon(
  [(p) => p.e === 2, vies.tourne(SX, SY, { v: -0.5 })],
  [(p) => p.c === "rose", vies.vague({ v: 70, ampl: 0.8, large: 40 })],
);
