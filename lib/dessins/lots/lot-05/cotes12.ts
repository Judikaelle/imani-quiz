/* 49b412c4-1d3f-4c89-ba1e-721c45d72dde — Combien de paires de côtes compte le squelette humain ? → 12 paires (24 côtes). La cage thoracique se dessine paire par paire autour de la colonne : de la première à la douzième, les deux dernières courtes (flottantes). */
import { aplat, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "cotes12";

const CX = 180;
const Y0 = 30; // la première paire, à sa vertèbre
const PAS = 13;
const ys = (k: number) => Y0 + k * PAS;
// La demi-largeur et la chute de chaque côte : elle s'ouvre vers le bas ; les deux dernières, flottantes, sont courtes.
const LARGE = [34, 52, 66, 76, 84, 90, 94, 96, 96, 92, 62, 44];
const CHUTE = [16, 24, 30, 36, 40, 44, 46, 48, 48, 46, 26, 16];

/** Une côte, d'un côté : elle part de sa vertèbre, s'écarte et redescend. */
function cote(P: Pinceau, k: number, s: 1 | -1, c: Couleur) {
  const y = ys(k);
  const n = 44;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const th = u * Math.PI * 0.62;
    const x = CX + s * (7 + LARGE[k] * Math.sin(th) / Math.sin(Math.PI * 0.62));
    const yy = y + CHUTE[k] * (1 - Math.cos(th)) / (1 - Math.cos(Math.PI * 0.62)) - 3 * Math.sin(u * Math.PI);
    P.point(x, yy, 1.35 - 0.45 * u, c, 0.2 * u);
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : la colonne, vertèbre par vertèbre.
  for (let y = 22; y <= 214; y += 7) aplat(P, [[CX - 5, y], [CX + 5, y], [CX + 5, y + 4.6], [CX - 5, y + 4.6]], "gris", { d: 1.1, r: 0.5, fond: 0.3, bord: 1 });
  // Douze paires, la première en haut : les deux côtés à la fois.
  for (let k = 0; k < 12; k++) {
    P.etape(k === 11 ? "carillon" : "tic");
    const c: Couleur = k === 11 ? "rose" : "encre";
    cote(P, k, -1, c);
    cote(P, k, 1, c);
    P.texte(CX + 122, ys(k) + 4, String(k + 1), { police: "sans", gras: k === 11, taille: k === 11 ? 13 : 9, c: k === 11 ? "rose" : "gris", aligne: "left" });
  }
  P.texte(CX - 156, 214, "12 paires", { police: "sans", gras: true, taille: 15, c: "rose", aligne: "left" });
};

// On respire : la cage s'ouvre et se referme, les côtes du bas davantage.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0 || Math.abs(p.x - CX) > 120) return [0, 0, 1, 1];
  const k = p.e - 1;
  const s = Math.sin(t * 1.1) * (0.02 + 0.004 * k);
  return [(p.x - CX) * s, 0, 1, 1];
};
