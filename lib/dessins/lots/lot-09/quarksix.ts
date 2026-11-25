/* f39bb67c-630d-4c93-897e-9db681ca3f06 — Combien de saveurs (types) de quarks compte le modèle standard de la physique des particules ? → 6. Six quarks rangés en trois générations de deux, comptés un à un ; seuls up et down, en orange, entrent aussi dans le proton (u u d) et le neutron (u d d) dessinés à côté. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "quarksix";
const R = 19;
// Les six saveurs, génération par génération : une colonne par génération.
const QUARKS: { s: string; x: number; y: number }[] = [
  { s: "u", x: 50, y: 72 },
  { s: "d", x: 50, y: 140 },
  { s: "c", x: 112, y: 72 },
  { s: "s", x: 112, y: 140 },
  { s: "t", x: 174, y: 72 },
  { s: "b", x: 174, y: 140 },
];
const PROTON = [290, 68] as const, NEUTRON = [290, 168] as const, RN = 36;
// Trois places dans un nucléon.
const PLACES = [[0, -14], [-13, 9], [13, 9]] as const;
const COMPOSITION = { u: [[PROTON, 0], [PROTON, 1], [NEUTRON, 0]], d: [[PROTON, 2], [NEUTRON, 1], [NEUTRON, 2]] } as const;
export const dessin: Dessin = (P) => {
  // Le décor : les trois générations, chacune dans son cadre.
  for (const x of [50, 112, 174]) P.trace([[x - 27, 44], [x + 27, 44], [x + 27, 168], [x - 27, 168]], { ferme: true, pas: 3.4, r: 0.6, c: "pale" });
  // Le proton et le neutron, vides.
  P.etape("souffle");
  for (const [[cx, cy], s] of [[PROTON, "p"], [NEUTRON, "n"]] as const) {
    P.cercle(cx, cy, RN, { pas: 1.7, r: 0.85, c: "encre" });
    P.texte(cx + RN + 12, cy - RN + 6, s, { police: "sans", gras: true, taille: 15, c: "encre" });
  }
  // Les six saveurs, une à une ; up et down entrent aussi dans les nucléons.
  QUARKS.forEach(({ s, x, y }, k) => {
    P.etape(k === 5 ? "carillon" : k < 2 ? "goutte" : "tic");
    const c = k < 2 ? "orange" : "encre";
    P.cercle(x, y, R, { pas: 1.5, r: 0.9, c });
    P.texte(x, y, s, { police: "sans", gras: true, taille: 18, c });
    if (s === "u" || s === "d")
      for (const [[cx, cy], j] of COMPOSITION[s]) {
        const [ox, oy] = PLACES[j];
        P.cercle(cx + ox, cy + oy, 9, { pas: 1.3, r: 0.7, c: "orange", t0: 0.15, t1: 0.15 });
        P.texte(cx + ox, cy + oy, s, { police: "sans", gras: true, taille: 11, c: "orange" });
      }
    if (k === 5) P.texte(112, 208, "6", { police: "titre", taille: 34, c: "rose" });
  });
};
// Les six saveurs s'allument tour à tour ; le proton et le neutron respirent autour de leurs trois quarks.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1, (p, i, t) => vies.respire(p.y < 118 ? PROTON[0] : NEUTRON[0], p.y < 118 ? PROTON[1] : NEUTRON[1], { ampl: 0.03, v: 2.4 })(p, i, t)],
  [(p) => p.e >= 2 && p.x < 210, vies.tour(QUARKS.map(({ x, y }) => [x, y]), { v: 1.6, ampl: 1.5 })],
);
