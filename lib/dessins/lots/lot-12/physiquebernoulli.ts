/* 49248e4a-a547-4c1c-91e3-9a4bf9650ac3 — Selon le théorème de Bernoulli pour un fluide parfait en écoulement stationnaire, que se passe-t-il quand la vitesse d'un fluide augmente dans une conduite horizontale ? → Sa pression diminue. Une conduite horizontale se resserre en son milieu, où le fluide file plus vite : des trois tubes dressés dessus, celui du rétrécissement a la colonne la plus basse. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physiquebernoulli";

const YC = 168; // l'axe de la conduite
const HL = 24, HE = 9; // demi-largeurs : large, étroite
const XG = 24, XD = 336;
// La demi-largeur de la conduite en x : large, resserrée entre 160 et 200, large à nouveau.
const h = (x: number) => {
  const bascule = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u)));
  const k = x < 180 ? bascule((x - 110) / 50) : 1 - bascule((x - 200) / 50);
  return HL - (HL - HE) * k;
};
const TUBES = [70, 180, 290];
const NIVEAUX = [52, 128, 52];
const DT = 4.5; // demi-largeur intérieure d'un tube
// Le temps de passage jusqu'en x : la vitesse est inverse de la largeur.
const TAU: number[] = [];
for (let x = 0, s = 0; x <= 360; x++) {
  TAU.push(s);
  s += h(x) / HL;
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol sous la conduite.
  P.ligne(XG, YC + HL + 18, XD, YC + HL + 18, { pas: 3.4, r: 0.6, c: "pale" });
  // La conduite, et ses trois tubes ouverts vers le haut.
  P.etape("souffle");
  for (const s of [-1, 1]) {
    const pts: [number, number][] = [];
    for (let x = XG; x <= XD; x += 2) {
      const dansTube = s < 0 && TUBES.some((xt) => Math.abs(x - xt) < DT);
      if (dansTube) {
        if (pts.length > 1) P.trace(pts, { pas: 2, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
        pts.length = 0;
        continue;
      }
      pts.push([x, YC + s * (h(x) + 1.5)]);
    }
    if (pts.length > 1) P.trace(pts, { pas: 2, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
  }
  for (const xt of TUBES) for (const s of [-1, 1]) P.ligne(xt + s * (DT + 1), YC - h(xt) - 1.5, xt + s * (DT + 1), 22, { pas: 2, r: 0.8, c: "encre", t0: 0.1, t1: 0.25 });
  // Le fluide qui coule : ses lignes se serrent dans le rétrécissement.
  P.etape("souffle");
  for (const f of [-0.6, 0, 0.6]) for (let x = XG + 2; x <= XD - 2; x += 3.2) P.point(x, YC + f * h(x), 0.75, "bleu", (0.3 * (x - XG)) / (XD - XG));
  P.texte(180, YC + HL + 32, "vite", { police: "sans", gras: true, taille: 14, c: "bleu" });
  // Les trois colonnes : la pression, là où chacune se dresse.
  [0, 2, 1].forEach((k) => {
    P.etape(k === 1 ? "carillon" : "goutte");
    const xt = TUBES[k];
    P.semer(() => true, [xt - DT, NIVEAUX[k], xt + DT, YC - h(xt)], {
      d: 1.25,
      r: 0.7,
      c: k === 1 ? "rose" : "bleu",
      proba: (_x, y) => (y < NIVEAUX[k] + 2.5 ? 1 : 0.55),
      t: (_x, y) => (0.3 * (YC - y)) / (YC - NIVEAUX[k]),
    });
  });
};

// Le fluide avance : des vagues le parcourent, plus vite dans le rétrécissement.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 2) return [0, 0, 1, 1];
  const u = ((TAU[Math.round(p.x)] / 40 - t * 0.9) % 1 + 1) % 1;
  return [0, 0, 1 + 0.8 * Math.exp(-((u - 0.5) ** 2) / 0.008), 1];
};
