/* 98e57f93-8702-478b-b545-c72708f45557 — Sur quelle difficulté mathématique repose la sécurité du chiffrement RSA, publié en 1978 par Ronald Rivest, Adi Shamir et Leonard Adleman ? → La difficulté de factoriser en facteurs premiers le produit de deux très grands nombres premiers. Deux nombres premiers secrets, p et q, donnent d'une flèche le produit public n ; le chemin du retour, de n vers p et q, est fermé d'un cadenas rose. */
import { anneau, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mathrsa";

const P1: [number, number] = [62, 72], Q1: [number, number] = [62, 156], RP = 22;
const N1: [number, number] = [282, 114], RN = 34;
const YA = 96, YR = 134, XA = 104, XB = N1[0] - RN - 8;
// Le cadenas, au milieu du retour.
const CAD: [number, number] = [(XA + XB) / 2, YR];

export const dessin: Dessin = (P) => {
  // Le décor : le trait de séparation entre ce qu'on garde et ce qu'on montre.
  P.ligne(196, 30, 196, 206, { pas: 4, r: 0.55, c: "pale" });
  // Les deux nombres premiers, gardés secrets.
  P.etape("goutte");
  anneau(P, P1[0], P1[1], RP, RP, 4, "indigo");
  P.texte(P1[0], P1[1] + 1, "p", { police: "titre", taille: 26, c: "indigo" });
  P.etape("goutte");
  anneau(P, Q1[0], Q1[1], RP, RP, 4, "indigo");
  P.texte(Q1[0], Q1[1] + 1, "q", { police: "titre", taille: 26, c: "indigo" });
  P.texte(P1[0], (P1[1] + Q1[1]) / 2, "×", { police: "sans", gras: true, taille: 20, c: "indigo" });
  P.texte(P1[0], 214, "secrets", { police: "sans", gras: true, taille: 14, c: "indigo" });
  // L'aller : multiplier, c'est facile — une flèche pleine.
  P.etape("souffle");
  P.semer(() => true, [XA, YA - 2.5, XB - 6, YA + 2.5], { d: 1.3, r: 0.7, c: "encre", t: (x) => (0.3 * (x - XA)) / (XB - XA) });
  P.semer((x, y) => x >= XB - 12 && Math.abs(y - YA) <= (XB - x) * 0.7, [XB - 12, YA - 9, XB, YA + 9], { d: 1.1, r: 0.7, c: "encre", t: () => 0.3 });
  // Le produit, rendu public.
  P.etape("goutte");
  anneau(P, N1[0], N1[1], RN, RN, 5, "encre");
  P.texte(N1[0], N1[1] + 1, "n", { police: "titre", taille: 34, c: "encre" });
  P.texte(N1[0], 176, "public", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Le retour : retrouver p et q depuis n — en pointillé, qui ne mène nulle part.
  P.etape("faux");
  for (let x = XB; x >= XA + 8; x -= 9) if (Math.abs(x - CAD[0]) > 20) P.ligne(x, YR, Math.max(XA + 8, x - 4.5), YR, { pas: 1.5, r: 0.7, c: "gris" });
  for (const s of [-1, 1]) P.ligne(XA, YR, XA + 9, YR + s * 6, { pas: 1.5, r: 0.75, c: "gris" });
  // Le cadenas qui le ferme.
  P.etape("carillon");
  const [cx, cy] = CAD;
  P.semer((x, y) => Math.abs(x - cx) <= 14 && y >= cy - 5 && y <= cy + 15, [cx - 14, cy - 5, cx + 14, cy + 15], { d: 1.15, r: 0.75, c: "rose", proba: (x, y) => (Math.abs(x - cx) > 11.5 || y < cy - 2.5 || y > cy + 12.5 ? 1 : 0.3) });
  P.trace(Array.from({ length: 25 }, (_, k): [number, number] => [cx + 9 * Math.cos(Math.PI + (k * Math.PI) / 24), cy - 5 + 12 * Math.sin(Math.PI + (k * Math.PI) / 24)]), { pas: 1.3, r: 1, c: "rose" });
  P.disque(cx, cy + 4, 2.4, { d: 0.8, r: 0.65, c: "rose" });
  P.ligne(cx, cy + 5, cx, cy + 9, { pas: 1, r: 0.7, c: "rose" });
};

// La flèche de l'aller s'allume de gauche à droite ; le cadenas résiste, secoué.
export const vie: Vie = vies.selon(
  [(p) => p.e === 3, vies.vague({ v: 80, ampl: 0.7, large: 150 })],
  [(p) => p.c === "rose", (p, _i, t) => {
    const a = 0.09 * Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.4));
    const [dx, dy] = [p.x - CAD[0], p.y - (CAD[1] - 17)];
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }],
);
