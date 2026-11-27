/* 57d8b377-52a9-4d20-a878-13eaf2b68e2d — Quel pays possède le plus long littoral du monde, en comptant l'ensemble de ses côtes et de ses innombrables îles ? → Le Canada. Le trait découpé des côtes canadiennes, mis bout à bout, s'enroule autour du globe : cinq tours serrés autour de son ventre, un par tour de Terre — plus de 200 000 km. */
import { sphere, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "littoralcanada";

const CX = 116, CY = 120, R = 84;
// Le globe vu un peu d'en haut : un parallèle est une ellipse.
const PENTE = 0.22;
// Cinq tours, serrés autour du ventre de la Terre (à ±20° au plus, chacun vaut au moins 94 % de l'équateur).
const LATITUDES = [20, 10, 0, -10, -20].map((d) => (d * Math.PI) / 180);

export const dessin: Dessin = (P) => {
  // Le décor : le bord du globe.
  P.cercle(CX, CY, R, { pas: 3, r: 0.6, c: "pale" });
  // La Terre.
  P.etape("souffle");
  sphere(P, CX, CY, R - 1, "bleu", "bleu", { d: 2.4 });
  // Cinq tours de côte découpée, un par étape ; le dernier dit la longueur.
  LATITUDES.forEach((phi, k) => {
    const fin = k === 4;
    P.etape(fin ? "carillon" : "goutte");
    const N = 360;
    for (let j = 0; j < N; j++) {
      const a = (2 * Math.PI * j) / N;
      // La côte : fjords et presqu'îles, un trait qui ne va jamais droit.
      const dent = 1.2 * Math.sin(a * 41 + k) + 0.8 * Math.sin(a * 97 + 2 * k) + 0.5 * Math.sin(a * 211);
      const devant = Math.sin(a) >= 0;
      if (!devant && j % 2) continue;
      const x = CX + R * Math.cos(phi) * Math.cos(a);
      const y = CY - R * Math.sin(phi) * Math.cos(PENTE) + R * Math.cos(phi) * Math.sin(PENTE) * Math.sin(a) + dent;
      P.point(x, y, devant ? 0.9 : 0.5, devant ? (fin ? "rose" : "encre") : "pale", (0.35 * j) / N);
    }
    if (k === 0) P.texte(276, 92, "Canada", { police: "sans", gras: true, taille: 20, c: "encre" });
    if (fin) P.texte(276, 150, "200 000 km", { police: "sans", gras: true, taille: 20, c: "rose" });
  });
};

export const vie: Vie = vies.lueur(CX, CY, { filtre: (p) => p.c === "encre" || p.c === "rose", v: 0.3, ampl: 0.9 });
