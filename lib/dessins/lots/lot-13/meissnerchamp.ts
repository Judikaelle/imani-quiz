/* 6cc9d97c-00de-490b-b78d-8cf90ced28c5 — L'effet Meissner, découvert en 1933 par Walther Meissner et Robert Ochsenfeld, distingue un supraconducteur d'un simple conducteur parfait par quelle propriété ? → Il expulse activement le champ magnétique de son volume. Deux billes froides dans le même champ : les lignes traversent le conducteur parfait, et contournent le supraconducteur en laissant son intérieur vide. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "meissnerchamp";

const R = 30, CY = 110, HAUT = 26, BAS = 194;
const GAUCHE = 95, DROITE = 265;
// Les lignes de champ, repérées par leur écart loin de la bille.
const ECARTS = [-48, -32, -18, -6, 6, 18, 32, 48];
// Une ligne qui contourne un cylindre parfaitement diamagnétique : x (1 − R² / r²) = c.
const contourne = (c: number, y: number) => {
  const s = Math.sign(c), cc = Math.abs(c);
  const g = (x: number) => x * (1 - (R * R) / (x * x + y * y));
  let [lo, hi] = [cc, cc + R];
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (g(m) < cc) lo = m;
    else hi = m;
  }
  return s * hi;
};

const bille = (P: Pinceau, cx: number) =>
  forme(P, (x, y) => Math.hypot(x - cx, y - CY) <= R, [cx - R, CY - R, cx + R, CY + R], (x, y) => (Math.hypot(x - cx + 10, y - CY + 10) > 28 && P.rng() < 0.5 ? "indigo" : "bleu"), {
    d: 1.6,
    fond: 0.22,
    t: (x, y) => (0.3 * Math.hypot(x - cx, y - CY)) / R,
  });

const lignes = (P: Pinceau, cx: number, c: Couleur, dx: (e: number, y: number) => number) => {
  for (const e of ECARTS) {
    const pts: [number, number][] = [];
    for (let y = BAS; y >= HAUT; y -= 2) pts.push([cx + dx(e, y - CY), y]);
    P.trace(pts, { pas: 2.6, r: 0.8, c, t0: 0, t1: 0.3 });
    // Le sens du champ : une pointe en haut de chaque ligne.
    const [x, y] = pts[pts.length - 1];
    for (const s of [-1, 1]) P.ligne(x, y, x + 3.5 * s, y + 5, { pas: 1.5, r: 0.8, c, t0: 0.3, t1: 0.32 });
  }
};

export const dessin: Dessin = (P) => {
  // Un conducteur parfait, refroidi : le champ reste figé en lui.
  P.etape("souffle");
  bille(P, GAUCHE);
  P.etape("goutte");
  lignes(P, GAUCHE, "gris", (e) => e);
  P.texte(GAUCHE, 222, "conducteur parfait", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Un supraconducteur, refroidi : il chasse le champ.
  P.etape("souffle");
  bille(P, DROITE);
  P.etape("carillon");
  lignes(P, DROITE, "rose", contourne);
  P.texte(DROITE, 222, "supraconducteur", { police: "sans", gras: true, taille: 14, c: "rose" });
};

// Le champ s'écoule vers le haut : une vague monte le long des lignes, qui longent le supraconducteur sans y entrer.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "gris" && p.c !== "rose") return [0, 0, 1, 1];
  const u = p.y - (BAS + 20 - ((t * 60) % (BAS - HAUT + 40)));
  return [0, 0, 1 + 0.55 * Math.exp(-(u * u) / 90), 1];
};
