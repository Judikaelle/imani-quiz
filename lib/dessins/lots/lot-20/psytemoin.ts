/* 498f0aff-33bf-4f06-b839-676cdbf93a7e — Comment appelle-t-on le phénomène, mis en évidence en 1968 par John Darley et Bibb Latané après le meurtre de Kitty Genovese, selon lequel la probabilité qu'une personne donnée porte secours à une victime diminue à mesure que le nombre de personnes présentes augmente ? → L'effet du témoin. Seule, une personne se penche sur la victime ; en foule, six personnes restent debout autour d'elle, chacune avec son point d'interrogation. */
import { distSeg, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "psytemoin";

const SOL = 182;
type Seg = readonly [number, number, number, number, number]; // x1, y1, x2, y2, épaisseur
type Tete = readonly [number, number, number];

/** Un corps fait de membres et d'une tête, lu par son contour. */
function corps(P: Pinceau, segs: readonly Seg[], [hx, hy, hr]: Tete, c: Couleur) {
  const dedans = (x: number, y: number) =>
    Math.hypot(x - hx, y - hy) <= hr || segs.some(([x1, y1, x2, y2, e]) => distSeg(x, y, [x1, y1], [x2, y2]) <= e);
  const xs = segs.flatMap((s) => [s[0], s[2]]).concat([hx - hr, hx + hr]);
  const ys = segs.flatMap((s) => [s[1], s[3]]).concat([hy - hr, hy + hr]);
  forme(P, dedans, [Math.min(...xs) - 6, Math.min(...ys) - 6, Math.max(...xs) + 6, Math.max(...ys) + 6], c, { d: 1.15, r: 0.7, fond: 0.4, e: 1.6 });
}

// Une personne allongée au sol, la tête à gauche.
function victime(P: Pinceau, x: number, k: number, c: Couleur) {
  corps(P, [[x + 9 * k, SOL - 6 * k, x + 28 * k, SOL - 6 * k, 4.6 * k], [x + 28 * k, SOL - 5 * k, x + 46 * k, SOL - 3.5 * k, 3 * k]], [x, SOL - 6.5 * k, 6 * k], c);
}

// Une personne debout, à l'échelle s (plus loin, plus petite).
function debout(P: Pinceau, x: number, pied: number, s: number, c: Couleur) {
  const y = (h: number) => pied - h * s;
  corps(
    P,
    [
      [x, y(44), x, y(24), 5 * s],
      [x - 1.5 * s, y(24), x - 4 * s, pied, 2.3 * s],
      [x + 1.5 * s, y(24), x + 4 * s, pied, 2.3 * s],
      [x - 4.5 * s, y(41), x - 7 * s, y(24), 1.8 * s],
      [x + 4.5 * s, y(41), x + 7 * s, y(24), 1.8 * s],
    ],
    [x, y(52), 6.5 * s],
    c,
  );
}

// La foule : six personnes debout, trois de chaque côté de la victime de droite.
const S = 1.25;
const FOULE = [164, 186, 208, 296, 318, 340];

export const dessin: Dessin = (P) => {
  // Le décor : le sol, et une cloison entre les deux scènes.
  P.ligne(16, SOL, 344, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  P.ligne(147, 80, 147, SOL - 8, { pas: 3.4, r: 0.55, c: "pale" });

  // Seule : une victime, et une personne qui s'agenouille et lui tend la main.
  P.etape("goutte");
  victime(P, 20, 1.25, "encre");
  P.etape("goutte");
  {
    // Le genou au sol, le buste penché, le bras tendu jusqu'à la victime.
    const k = 1.25, X = 100;
    const q = (dx: number, h: number): [number, number] => [X + dx * k, SOL - h * k];
    corps(
      P,
      [
        [...q(4, 2), ...q(24, 2), 2.6 * k], // le tibia, au sol
        [...q(4, 3), ...q(12, 24), 3.2 * k], // la cuisse
        [...q(12, 24), ...q(-4, 42), 5 * k], // le buste, penché
        [...q(-4, 40), ...q(-24, 10), 2 * k], // le bras, jusqu'à la victime
      ],
      [...q(-12, 50), 6.5 * k],
      "encre",
    );
  }

  // En foule : une autre victime, et autour, des gens qui restent debout.
  P.etape("goutte");
  victime(P, 230, 1.1, "encre");
  FOULE.forEach((x) => {
    P.etape("tic");
    debout(P, x, SOL, S, "gris");
  });

  // Personne ne bouge : chacun attend qu'un autre agisse.
  P.etape("carillon");
  for (const x of FOULE) P.texte(x, SOL - 84, "?", { police: "titre", taille: 20, c: "rose" });
};

// L'une se penche et se redresse sur la victime ; dans la foule, chacun se dandine sur place, sans avancer.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2 && p.y < SOL - 20) {
    const a = 0.06 * (0.5 + 0.5 * Math.sin(t * 2.2));
    const [dx, dy] = [p.x - (100 + 12 * 1.25), p.y - (SOL - 24 * 1.25)];
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }
  if (p.e >= 4) {
    // Le balancement d'un pied sur l'autre, plus marqué en haut du corps.
    const h = Math.max(0, SOL - p.y) / (60 * S);
    return [1.6 * h * Math.sin(t * 1.4 + p.e * 2.1), 0, 1, 1];
  }
  return [0, 0, 1, 1];
};
