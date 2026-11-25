/* 82af06e4-62ed-4e5e-b1cd-873d4be367b6 — Au cœur des étoiles massives, la chaîne des fusions s'arrête à quel élément, dont la fusion absorberait de l'énergie au lieu d'en libérer ? → Le fer. Une étoile massive en coupe, couche après couche du dehors vers le centre — hydrogène, hélium, carbone, néon, oxygène, silicium — jusqu'au cœur de fer, rose, où la chaîne s'arrête. */
import { dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "fusionfer";

// La moitié haute de l'étoile, posée sur sa coupe.
const CX = 180, CY = 206;
const COEUR = 26;
// La chaîne de l'information, du dehors vers le centre : chaque couche brûle la suivante.
const COUCHES: { s: string; r: number; c: Couleur }[] = [
  { s: "H", r: 158, c: "jaune" },
  { s: "He", r: 136, c: "jaune" },
  { s: "C", r: 114, c: "orange" },
  { s: "Ne", r: 92, c: "orange" },
  { s: "O", r: 70, c: "orange" },
  { s: "Si", r: 48, c: "rouge" },
];
const interieur = (k: number) => (k + 1 < COUCHES.length ? COUCHES[k + 1].r : COEUR);

export const dessin: Dessin = (P) => {
  // Le décor : la coupe.
  P.ligne(CX - 168, CY + 2, CX + 168, CY + 2, { pas: 3.2, r: 0.6, c: "pale" });
  // Les couches, de la plus légère à la plus lourde.
  COUCHES.forEach(({ s, r, c }, k) => {
    P.etape(k === 0 ? "souffle" : "goutte");
    const r0 = interieur(k);
    const dedans = (x: number, y: number) => y <= CY && dist(x, y, CX, CY) <= r && dist(x, y, CX, CY) > r0;
    P.semer(dedans, [CX - r, CY - r, CX + r, CY], {
      d: 1.6,
      r: (x, y) => 0.55 + 0.35 * ((dist(x, y, CX, CY) - r0) / (r - r0)),
      c,
      proba: (x, y) => {
        const q = dist(x, y, CX, CY);
        return r - q < 2.6 ? 1 : 0.22;
      },
      t: (x, y) => 0.25 * (Math.atan2(CY - y, x - CX) / Math.PI),
    });
    P.texte(CX, CY - (r + r0) / 2, s, { police: "sans", gras: true, taille: 14, c: "encre" });
  });
  // Le cœur de fer : la chaîne s'arrête là.
  P.etape("carillon");
  P.semer((x, y) => y <= CY && dist(x, y, CX, CY) <= COEUR, [CX - COEUR, CY - COEUR, CX + COEUR, CY], {
    d: 1.15,
    r: 0.8,
    c: "rose",
    t: (x, y) => (0.2 * dist(x, y, CX, CY)) / COEUR,
  });
  P.texte(CX, CY - 11, "Fe", { police: "sans", gras: true, taille: 15, c: "encre" });
  P.texte(CX, 228, "cœur de fer", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Une onde descend de couche en couche jusqu'au cœur, qui bat et la garde.
export const vie: Vie = (p, _i, t) => {
  const q = dist(p.x, p.y, CX, CY);
  if (p.e === COUCHES.length + 1) {
    const s = 0.05 * Math.max(0, Math.sin(t * 2.4)) ** 3;
    return [(p.x - CX) * s, (p.y - CY) * s, 1, 1];
  }
  const front = COUCHES[0].r + 20 - ((t * 45) % (COUCHES[0].r + 10 - COEUR));
  const u = q - front;
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 60), 1];
};
