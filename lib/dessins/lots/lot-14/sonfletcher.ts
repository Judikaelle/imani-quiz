/* 56fe2847-1223-4be8-ac91-0e687bacd834 — Que montrent les courbes de Fletcher-Munson, établies dans les années 1930 ? → La sensibilité de l'oreille humaine aux différentes fréquences varie selon le volume d'écoute. Trois courbes isosoniques, du fort au faible volume : presque plates en haut, elles se creusent en bas, où graves et aigus doivent être renforcés pour sonner comme les médiums. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "sonfletcher";

// Le graphique : la fréquence en x (des graves aux aigus), le niveau qu'il faut en y.
const GX0 = 40, GX1 = 330, GY = 204;
const xDe = (u: number) => GX0 + 8 + u * (GX1 - GX0 - 16);
// Une courbe d'égale sonie, de forme seulement (aucune valeur n'est lue) : les graves
// remontent d'autant plus que le volume est bas, un creux vers les aigus, puis les aigus remontent.
const niveau = (u: number, L: number, graves: number, aigus: number) =>
  L + graves * Math.max(0, 1 - u / 0.5) ** 1.8 - 7 * Math.exp(-(((u - 0.74) / 0.08) ** 2)) + aigus * Math.max(0, (u - 0.8) / 0.2) ** 2;
const COURBES = [
  { L: 150, graves: 22, aigus: 16 },
  { L: 95, graves: 44, aigus: 22 },
  { L: 40, graves: 92, aigus: 34 },
];
const yDe = (v: number) => GY - v;

export const dessin: Dessin = (P) => {
  // Le décor : les deux axes.
  P.ligne(GX0, GY, GX1, GY, { pas: 3.4, r: 0.65, c: "pale" });
  // L'axe du niveau : un coin qui s'élargit vers le haut, comme un bouton de volume.
  P.ligne(GX0, GY, GX0, 18, { pas: 3.4, r: 0.65, c: "pale" });
  P.ligne(GX0, GY, GX0 - 11, 18, { pas: 3.4, r: 0.65, c: "pale" });
  P.ligne(GX0 - 11, 18, GX0, 18, { pas: 3.4, r: 0.65, c: "pale" });
  P.texte(GX0 + 6, 222, "graves", { police: "sans", gras: true, taille: 13, c: "gris", aligne: "left" });
  P.texte(GX1 - 4, 222, "aigus", { police: "sans", gras: true, taille: 13, c: "gris", aligne: "right" });
  // Du plus fort au plus faible volume : chaque courbe donne le niveau qu'il faut pour entendre aussi fort.
  COURBES.forEach(({ L, graves, aigus }, k) => {
    const fin = k === COURBES.length - 1;
    P.etape(fin ? "carillon" : "goutte");
    P.trace(
      Array.from({ length: 80 }, (_, j): [number, number] => [xDe(j / 79), yDe(niveau(j / 79, L, graves, aigus))]),
      { pas: fin ? 1.7 : 2.1, r: fin ? 1.05 : 0.8, c: fin ? "rose" : "gris", t0: 0, t1: 0.35 },
    );
    if (fin) {
      // Ce qu'il faut ajouter aux graves et aux aigus pour qu'ils sonnent comme les médiums.
      P.ligne(xDe(0), yDe(L), xDe(1), yDe(L), { pas: 4, r: 0.6, c: "rose", t0: 0.2, t1: 0.4 });
      for (const u of [0.045, 0.975]) {
        const x = xDe(u);
        const h = niveau(u, L, graves, aigus) - L;
        P.ligne(x, yDe(L) - 3, x, yDe(L + h) + 3, { pas: 1.6, r: 0.9, c: "rose", t0: 0.35, t1: 0.45 });
        for (const s of [-1, 1]) P.ligne(x, yDe(L + h) + 3, x + 4 * s, yDe(L + h) + 9, { pas: 1.4, r: 0.9, c: "rose", t0: 0.45, t1: 0.45 });
      }
    }
  });
};

// Un balayage passe des graves aux aigus, le long des courbes, comme un son qui monte.
export const vie: Vie = vies.vague({ filtre: (p) => p.e > 0, v: 110, long: 330, ampl: 0.9, large: 140 });
