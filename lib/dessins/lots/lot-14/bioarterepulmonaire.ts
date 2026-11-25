/* 3495e8e3-e059-49c3-a4d4-20a0f31cb31f — Après la naissance, quel vaisseau, à la différence de toutes les autres artères du corps, transporte du sang pauvre en oxygène ? → L'artère pulmonaire. Un cœur entre deux poumons : les veines pulmonaires y ramènent le sang rouge, et l'artère pulmonaire, qui en PART, emmène aux poumons un sang bleu, pauvre en oxygène. */
import { distSeg, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "bioarterepulmonaire";

type Chemin = [number, number][];
// Le cœur : son côté droit (à gauche sur le dessin) bleu, son côté gauche rouge.
const CX = 180, CY = 172, K = 40;
const dansCoeur = (x: number, y: number) => {
  const nx = (x - CX) / K, ny = -(y - CY) / K;
  return (nx * nx + ny * ny - 1) ** 3 - nx * nx * ny ** 3 <= 0;
};
// Deux poumons, plus étroits en haut.
const POUMONS: [number, number][] = [[86, 90], [274, 90]];
const dansPoumon = ([px, py]: [number, number]) => (x: number, y: number) => {
  const v = (y - py) / 64;
  if (Math.abs(v) > 1) return false;
  const rx = 48 * (0.72 + 0.28 * (v + 1) / 2);
  return Math.abs(x - px) <= rx * Math.sqrt(1 - v * v);
};
// L'artère part du cœur droit, monte, et se partage entre les deux poumons.
const TRONC: Chemin = [[163, 136], [165, 104], [176, 72]];
const ARTERES: Chemin[] = [TRONC, [[176, 72], [150, 63], [116, 68]], [[176, 72], [208, 63], [244, 68]]];
// Les veines ramènent le sang des poumons au cœur gauche.
const VEINES: Chemin[] = [[[120, 114], [150, 108], [186, 112], [198, 132]], [[240, 114], [214, 114], [200, 132]]];
const dAuChemin = (x: number, y: number, ch: Chemin) => Math.min(...ch.slice(1).map((b, k) => distSeg(x, y, ch[k], b)));

/** Un vaisseau : un tube serré au bord, troué là où il passe derrière un autre. */
function vaisseau(P: Pinceau, ch: Chemin, c: Couleur, derriere: Chemin | null) {
  const w = 4.2;
  const xs = ch.map((p) => p[0]), ys = ch.map((p) => p[1]);
  P.semer(
    (x, y) => dAuChemin(x, y, ch) <= w && !(derriere && dAuChemin(x, y, derriere) < w + 3.5),
    [Math.min(...xs) - w, Math.min(...ys) - w, Math.max(...xs) + w, Math.max(...ys) + w],
    { d: 1.05, r: 0.7, c, proba: (x, y) => (dAuChemin(x, y, ch) > w - 1.6 ? 1 : 0.45), t: (x) => 0.25 * Math.abs(x - ch[0][0]) / 90 },
  );
}
/** Une petite flèche en V, posée sur un vaisseau, qui dit le sens du sang. */
function fleche(P: Pinceau, x: number, y: number, a: number) {
  for (const s of [-1, 1]) P.ligne(x + 2.5 * Math.cos(a), y + 2.5 * Math.sin(a), x + 2.5 * Math.cos(a) - 5.5 * Math.cos(a + s * 0.75), y + 2.5 * Math.sin(a) - 5.5 * Math.sin(a + s * 0.75), { pas: 1, r: 0.7, c: "encre" });
}

export const dessin: Dessin = (P) => {
  // Les deux poumons.
  P.etape("souffle");
  for (const pm of POUMONS) forme(P, dansPoumon(pm), [pm[0] - 50, pm[1] - 66, pm[0] + 50, pm[1] + 66], "gris", { d: 1.7, fond: 0.12 });
  // Le cœur : à gauche du dessin le sang usé, à droite le sang oxygéné.
  P.etape("souffle");
  const B = [CX - 1.2 * K, CY - 1.3 * K, CX + 1.2 * K, CY + 1.05 * K] as const;
  forme(P, (x, y) => dansCoeur(x, y) && x < CX - 2, B, "bleu", { d: 1.5, fond: 0.3 });
  forme(P, (x, y) => dansCoeur(x, y) && x > CX + 2, B, "rouge", { d: 1.5, fond: 0.3 });
  // Les veines pulmonaires lui ramènent le sang rouge.
  P.etape("goutte");
  vaisseau(P, VEINES[0], "rouge", TRONC);
  vaisseau(P, VEINES[1], "rouge", null);
  fleche(P, 138, 110.5, -0.2);
  fleche(P, 226, 114, Math.PI);
  P.texte(212, 92, "veine", { police: "sans", gras: true, taille: 15, c: "rouge" });
  // L'artère pulmonaire en part : du sang bleu, vers les poumons.
  P.etape("carillon");
  ARTERES.forEach((ch) => vaisseau(P, ch, "bleu", null));
  fleche(P, 165, 112, -Math.PI / 2 + 0.06);
  fleche(P, 140, 64.5, Math.PI + 0.14);
  fleche(P, 220, 64.5, -0.14);
  P.texte(180, 42, "artère", { police: "sans", gras: true, taille: 16, c: "bleu" });
};

// Le cœur bat ; le sang file, en s'éloignant du cœur dans l'artère et en y revenant par les veines.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2) {
    const s = 0.045 * Math.max(0, Math.sin(t * 5)) ** 6;
    return [-(p.x - CX) * s, -(p.y - CY) * s, 1, 1];
  }
  if (p.e === 1) {
    const [px, py] = p.x < CX ? POUMONS[0] : POUMONS[1];
    const s = 0.02 * Math.sin(t * 1.4);
    return [(p.x - px) * s, (p.y - py) * s, 1, 1];
  }
  if ((p.e === 3 || p.e === 4) && p.c !== "encre") {
    // L'abscisse curviligne, à peu près : depuis le cœur pour l'artère, depuis le poumon pour les veines.
    const s = p.e === 4 ? (p.y > 72 ? 136 - p.y : 64 + Math.abs(p.x - 176)) : p.x < 200 && p.y < 120 ? p.x - 120 : 240 - p.x;
    const u = s - ((t * 70) % 190) + 20;
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 120), 1];
  }
  return [0, 0, 1, 1];
};
