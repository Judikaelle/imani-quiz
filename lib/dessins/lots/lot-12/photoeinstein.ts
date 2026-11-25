/* 3982e4a7-0552-462a-a1cd-8d8e8e643447 — Albert Einstein a reçu le prix Nobel de physique 1921 non pour la relativité, mais pour son explication de quel phénomène ? → L'effet photoélectrique. La lumière arrive en grains, des photons, sur une plaque de métal ; chacun en arrache un électron rose, qui s'envole. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "photoeinstein";

// La plaque de métal, et les quatre points d'impact.
const SURF = 168;
const IMPACTS = [64, 132, 200, 268];
// Un photon descend d'en haut à gauche ; son électron repart en haut à droite.
const PH: [number, number] = [30, 96];
const EL: [number, number] = [26, -46];

export const dessin: Dessin = (P) => {
  // La plaque de métal.
  P.etape("souffle");
  aplat(P, rect(26, SURF, 334, 212), (_x, y) => (y < SURF + 3 ? "encre" : "gris"), { fond: 0.22, bord: 3 });
  IMPACTS.forEach((x, k) => {
    // Un photon : un grain de lumière, et sa traîne.
    P.etape("tic");
    const [x0, y0] = [x - PH[0], SURF - PH[1]];
    for (let j = 0; j <= 14; j++) {
      const u = j / 14;
      P.point(x0 + PH[0] * 0.82 * u, y0 + PH[1] * 0.82 * u, 0.45 + 0.6 * u, "orange", 0.15 * u);
    }
    P.bille(x - PH[0] * 0.08, SURF - PH[1] * 0.08 - 3, 5.6, "jaune", 0.15);
    if (k === 0) P.texte(24, 52, "photons", { aligne: "left", police: "sans", gras: true, taille: 15, c: "orange" });
    // L'électron qu'il arrache au métal.
    const fin = k === IMPACTS.length - 1;
    P.etape(fin ? "carillon" : "goutte");
    for (let j = 1; j <= 9; j++) {
      const u = j / 10;
      P.point(x + 3 + EL[0] * 0.8 * u, SURF - 3 + EL[1] * 0.8 * u, 0.45 + 0.35 * u, "rose", 0.12 * u);
    }
    P.bille(x + 3 + EL[0], SURF - 3 + EL[1], 5.2, "rose", 0.12);
    if (fin) P.texte(344, 96, "électrons", { aligne: "right", police: "sans", gras: true, taille: 15, c: "rose" });
  });
};

// Les électrons s'éloignent du métal et y reviennent, chacun à son rythme ; un éclat descend le long des photons.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2) return [0, 0, 1, 1];
  const k = Math.floor((p.e - 2) / 2);
  if (p.c === "rose") {
    const d = 2.4 * (1 + Math.sin(t * 2.1 + k * 1.7));
    const n = Math.hypot(EL[0], EL[1]);
    return [(EL[0] / n) * d, (EL[1] / n) * d, 1, 1];
  }
  const front = SURF - PH[1] + ((t * 60 + k * 23) % (PH[1] + 10));
  return [0, 0, 1 + 0.6 * Math.exp(-((p.y - front) ** 2) / 50), 1];
};
