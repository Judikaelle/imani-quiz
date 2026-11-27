/* 631b9e19-cd2e-4e30-9df9-deeb27d47958 — Quel îlot rocheux normand, surmonté d'une abbaye médiévale et que la mer encercle aux grandes marées, est l'un des sites les plus visités de France ? → Le Mont-Saint-Michel. Le Mont et son abbaye, de profil sur les grèves : à marée basse, la mer reste au loin ; aux grandes marées, elle monte de 15 m et l'encercle. */
import { boite, distBord, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { OptionsDeSemis, Pinceau } from "@/lib/dessins/planche";
export const nom = "geomontmichel";

type Poly = [number, number][];
/** Le dedans d'un polygone, précalculé par rangées de 0,25 unité : quelques comparaisons par essai, au lieu d'un tour du polygone. */
function dedansDe(pts: Poly): (x: number, y: number) => boolean {
  const PAS = 0.25;
  const [x0, y0, x1, y1] = boite(pts, 0);
  const rangees: number[][] = [];
  for (let y = y0; y <= y1 + PAS; y += PAS) {
    const xs: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    rangees.push(xs.sort((a, b) => a - b));
  }
  return (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    let dans = false;
    for (const v of rangees[Math.round((y - y0) / PAS)]) {
      if (x < v) break;
      dans = !dans;
    }
    return dans;
  };
}
/** L'aplat des pinceaux (bord serré, dedans clairsemé), avec ce dedans précalculé. */
function aplatRapide(P: Pinceau, pts: Poly, c: OptionsDeSemis["c"], o: OptionsDeSemis & { fond?: number; bord?: number } = {}) {
  const fond = o.fond ?? 0.3, bord = o.bord ?? 4;
  P.semer(dedansDe(pts), boite(pts), { d: 1.7, r: 0.7, c, proba: (x, y) => fond + (1 - fond) * Math.exp(-distBord(x, y, pts) / bord), ...o });
}

// Les grèves : plates au pied du Mont, puis qui descendent vers le large des deux côtés.
const sable = (x: number) => 192 + 32 * Math.max(0, (Math.abs(x - 180) - 90) / 70) ** 2;
// Le marnage : 15 m, à 1,3 unité par mètre.
const BASSE = 204, HAUTE = BASSE - 15 * 1.3;
// Le rocher, ses remparts et le village, en pyramide.
const ROC: [number, number][] = [
  [98, 193], [104, 185], [122, 182], [130, 174], [140, 166], [148, 156], [153, 146], [156, 134], [156, 128],
  [204, 128], [204, 134], [207, 146], [212, 156], [220, 166], [230, 174], [238, 182], [256, 185], [262, 193],
];
const ROCHER = dedansDe(ROC);
// L'abbaye : le bloc de ses bâtiments, et la nef de l'église sous son toit.
const ABBAYE: [number, number][] = [
  [156, 134], [156, 112], [166, 112], [166, 101], [172, 95], [188, 95], [194, 101], [194, 112], [204, 112], [204, 134],
];
// Le clocher et sa flèche.
const FLECHE = (x: number, y: number) => (Math.abs(x - 180) <= 5.5 && y >= 72 && y <= 97) || (y >= 30 && y < 72 && Math.abs(x - 180) <= 4.8 * ((y - 30) / 42));
const dansLaMer = (x: number, y: number, niveau: number) => y >= niveau && y <= sable(x) && !ROCHER(x, y);

export const dessin: Dessin = (P) => {
  // Le décor : les grèves.
  for (let x = 20; x <= 340; x += 3.2) P.point(x, sable(x), 0.65, "gris");
  P.semer((x, y) => y > sable(x) + 2 && y < sable(x) + 9 && y < 228, [20, 192, 340, 228], { d: 3, r: 0.5, c: "pale" });

  // Le rocher.
  P.etape("souffle");
  forme(P, ROCHER, [96, 126, 264, 194], "gris", { d: 1.5, r: 0.7, fond: 0.3 });
  // Les remparts, au pied.
  P.trace([[104, 185], [122, 182], [238, 182], [256, 185]], { pas: 1.8, r: 0.85, c: "encre" });
  // L'abbaye sur son sommet.
  P.etape("goutte");
  aplatRapide(P, ABBAYE, "encre", { d: 1.4, r: 0.75, fond: 0.35, bord: 2.5 });
  // Le clocher, sa flèche, et l'archange tout en haut.
  P.etape("goutte");
  forme(P, FLECHE, [173, 28, 187, 98], "encre", { d: 1.1, r: 0.7, fond: 0.5, e: 1.6 });
  P.bille(180, 27, 2.2, "jaune", 0.2);

  // À marée basse, la mer est au loin, au bout des grèves.
  P.etape("goutte");
  P.semer((x, y) => dansLaMer(x, y, BASSE), [20, BASSE, 340, 228], { d: 1.5, r: (_x, y) => (y < BASSE + 2 ? 0.9 : 0.75), c: "bleu" });
  // Aux grandes marées, elle monte et encercle le Mont.
  P.etape("souffle");
  P.semer((x, y) => dansLaMer(x, y, HAUTE) && y < BASSE, [20, HAUTE, 340, BASSE], {
    d: 1.9,
    r: (_x, y) => (y < HAUTE + 2 ? 0.8 : 0.55),
    c: "bleu",
    proba: (_x, y) => (y < HAUTE + 2 ? 1 : 0.3),
    t: (x) => (0.35 * Math.abs(x - 180)) / 160,
  });

  // La réponse : 15 m entre la basse mer et la pleine mer.
  P.etape("carillon");
  const X = 322;
  P.ligne(X, BASSE, X, HAUTE, { pas: 1.6, r: 0.8, c: "rose", t0: 0, t1: 0.2 });
  for (const y of [BASSE, HAUTE]) P.ligne(X - 6, y, X + 6, y, { pas: 1.5, r: 0.8, c: "rose" });
  P.texte(X - 4, HAUTE - 16, "15 m", { police: "titre", taille: 22, c: "rose", gras: true });
};

// La mer ondule autour du Mont, la pleine mer plus que la basse.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  const a = p.y < BASSE ? 1.3 : 0.6;
  return [0.8 * Math.sin(t * 0.9 + p.y * 0.05), a * Math.sin(t * 1.4 + p.x * 0.045), 1, 1];
};
