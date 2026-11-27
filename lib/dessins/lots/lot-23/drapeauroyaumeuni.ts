/* 8f34e667-9b20-4ea1-936b-30dd634ebcc0 — Quel pays correspond à ce drapeau ? → Royaume-Uni. Les trois croix arrivent l'une après l'autre sur la même toile, à leurs vraies proportions (1:2) — la droite rouge, l'oblique blanche sur le bleu, l'oblique rouge décalée — et le dernier temps achève l'Union Jack. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drapeauroyaumeuni";

// Le drapeau, en 1:2 : 60 × 30 unités de 5 px.
const X0 = 30, Y0 = 32, W = 300, H = 150, U = H / 30;
const L = Math.hypot(W, H);
// Distance signée aux deux diagonales : s1 > 0 au-dessus de la diagonale qui descend,
// s2 > 0 au-dessous de celle qui monte.
const s1 = (x: number, y: number) => ((x - X0) * H - (y - Y0) * W) / L;
const s2 = (x: number, y: number) => ((x - X0) * H + (y - Y0) * W - W * H) / L;
const dedans = (x: number, y: number) => x >= X0 && x <= X0 + W && y >= Y0 && y <= Y0 + H;
// Saint Georges : rouge de 6 unités, bordé de blanc jusqu'à 10.
const george = (x: number, y: number, demi: number) => Math.abs(x - (X0 + W / 2)) <= demi * U || Math.abs(y - (Y0 + H / 2)) <= demi * U;
// Saint André : sautoir blanc de 6 unités.
const andre = (x: number, y: number) => Math.abs(s1(x, y)) <= 3 * U || Math.abs(s2(x, y)) <= 3 * U;
// Saint Patrick : 2 unités de rouge, d'un seul côté de chaque diagonale, en moulinet
// (au guindant, le large blanc reste au-dessus).
const patrick = (x: number, y: number) => {
  const gauche = x < X0 + W / 2;
  const a = s1(x, y), b = s2(x, y);
  const haut = y < Y0 + H / 2;
  if (haut && gauche) return a <= 0 && a >= -2 * U;
  if (!haut && !gauche) return a >= 0 && a <= 2 * U;
  if (haut && !gauche) return b <= 0 && b >= -2 * U;
  return b >= 0 && b <= 2 * U;
};
// Ce qui reste bleu.
const bleu = (x: number, y: number) => dedans(x, y) && !andre(x, y) && !george(x, y, 5);
// La distance au blanc le plus proche, pour serrer les grains au bord.
const auBord = (x: number, y: number) =>
  Math.min(
    Math.abs(s1(x, y)) - 3 * U,
    Math.abs(s2(x, y)) - 3 * U,
    Math.abs(x - (X0 + W / 2)) - 5 * U,
    Math.abs(y - (Y0 + H / 2)) - 5 * U,
    x - X0,
    X0 + W - x,
    y - Y0,
    Y0 + H - y,
  );

export const dessin: Dessin = (P) => {
  // Le décor : le bord de l'étoffe.
  P.trace(rect(X0, Y0, X0 + W, Y0 + H), { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // Saint Georges, l'Angleterre : la croix droite, rouge.
  P.etape("goutte");
  P.semer((x, y) => dedans(x, y) && george(x, y, 3), [X0, Y0, X0 + W, Y0 + H], {
    d: 1.5,
    r: 0.8,
    c: "rouge",
    t: (x, y) => 0.3 * Math.min(Math.abs(x - (X0 + W / 2)), Math.abs(y - (Y0 + H / 2))) / 50,
  });
  // Saint André, l'Écosse : le bleu, et son sautoir blanc.
  P.etape("souffle");
  P.semer(bleu, [X0, Y0, X0 + W, Y0 + H], {
    d: 1.6,
    r: (x, y) => (auBord(x, y) < 3 ? 0.85 : 0.7),
    c: "indigo",
    proba: (x, y) => 0.35 + 0.65 * Math.exp(-auBord(x, y) / 3.5),
    t: (x) => (0.3 * (x - X0)) / W,
  });
  // Saint Patrick, l'Irlande : le sautoir rouge, décalé — et c'est l'Union Jack.
  P.etape("carillon");
  P.semer((x, y) => dedans(x, y) && patrick(x, y) && !george(x, y, 5), [X0, Y0, X0 + W, Y0 + H], {
    d: 1.4,
    r: 0.8,
    c: "rouge",
    t: (x, y) => (0.3 * Math.hypot(x - (X0 + W / 2), y - (Y0 + H / 2))) / 170,
  });
  P.texte(180, 210, "Royaume-Uni", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// L'étoffe flotte au vent, tenue à la hampe : rien ne bouge au bord gauche.
export const vie: Vie = (p, _i, t) => {
  const u = Math.max(0, Math.min(1, (p.x - X0) / W));
  return [-0.6 * u * Math.sin(t * 2 - u * 5), 2.6 * u * Math.sin(t * 2 - u * 5), 1, 1];
};
