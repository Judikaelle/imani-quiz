/* e18c6b6d-53ae-408e-a533-c2a1c13aff2b — Comment appelle-t-on le phénomène par lequel la fréquence perçue d'une onde change selon le mouvement relatif entre la source et l'observateur ? → L'effet Doppler. Une ambulance file vers la droite en semant des ondes : devant elle elles se tassent (aigu), derrière elles s'écartent (grave). */
import { boite, dansPoly, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "ondedoppler";

// La sirène est en (XS, YS - 10) ; elle va à 0,55 fois la vitesse du son.
const XS = 232, YS = 118, V = 0.55, K = 0.72;
// Chaque onde est partie il y a « r » : son centre est resté là où était la sirène.
const ONDES = [95, 77, 59, 41].map((r) => ({ cx: XS - V * r, r }));
const SOL = YS + 11;

/** L'ambulance, de profil, vers la droite : la caisse, la cabine, la croix, deux roues. */
const CAISSE: [number, number][] = ([[-24, -10], [8, -10], [8, -3], [16, -3], [24, 3], [24, 8], [-24, 8]] as const).map(([x, y]): [number, number] => [XS + K * x, YS + K * y]);
function ambulance(P: Pinceau) {
  P.trace(CAISSE, { ferme: true, pas: 1.4, r: 0.8, c: "encre", t0: 0, t1: 0.15 });
  forme(P, (x, y) => dansPoly(x, y, CAISSE), boite(CAISSE), "encre", { d: 1.6, r: 0.6, fond: 0.18 });
  P.ligne(XS - 6, YS - 4, XS - 6, YS + 3, { pas: 1.1, r: 0.8, c: "rouge" });
  P.ligne(XS - 9.5, YS - 0.5, XS - 2.5, YS - 0.5, { pas: 1.1, r: 0.8, c: "rouge" });
  for (const x of [XS - 10, XS + 10]) P.bille(x, YS + 7, 3.6, "encre", 0.05);
}

export const dessin: Dessin = (P) => {
  // Le décor : la route.
  P.ligne(20, SOL + 4, 340, SOL + 4, { pas: 3.4, r: 0.6, c: "pale" });
  // L'ambulance et sa sirène.
  P.etape("souffle");
  ambulance(P);
  P.disque(XS, YS - 10, 3, { d: 0.9, r: 0.7, c: "rouge" });
  for (const [dy, lg] of [[-5, 12], [0, 18], [5, 12]]) P.ligne(XS - 22 - lg, YS + dy, XS - 22, YS + dy, { pas: 2.4, r: 0.6, c: "gris" });
  // Les ondes, de la plus ancienne à la plus récente : centrées là où la sirène se trouvait.
  ONDES.forEach(({ cx, r }) => {
    P.etape("tic");
    P.cercle(cx, YS - 10, r, { pas: 2.6, r: 0.85, c: "bleu", t0: 0, t1: 0.15 });
  });
  // Derrière, elles s'écartent : grave.
  P.etape("goutte");
  P.texte(118, 228, "grave", { police: "sans", gras: true, taille: 17, c: "bleu" });
  // Devant, elles se tassent : aigu.
  P.etape("carillon");
  P.texte(262, 228, "aigu", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Les ondes s'élargissent doucement depuis leur centre ; la sirène clignote.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rouge" && p.y < YS - 7) return [0, 0, 1 + 0.6 * Math.max(0, Math.sin(t * 7)), 1];
  if (p.c !== "bleu") return [0, 0, 1, 1];
  const o = ONDES[p.e - 2];
  if (!o) return [0, 0, 1, 1];
  const s = (2.2 / o.r) * (1 + Math.sin(t * 2.4 - p.e * 0.9));
  return [(p.x - o.cx) * s, (p.y - (YS - 10)) * s, 1, 1];
};
