/**
 * Lot 03 des dessins des questions — la.
 *
 * Porté de la maquette « Le truc qui reste » (Tony et Claude, 27 octobre
 * 2026) : chaque dessin, son animation une fois posé (`VIES`), et la
 * question qu'il illustre. Les questions ne sont pas encore dans la base de
 * Hyphe : voir lib/dessins/catalogue.ts.
 */

import type { Couleur, Pinceau, PointDuDessin, Pt } from "@/lib/dessins/planche";
import {
  aplat,
  borne,
  boite,
  dansPoly,
  dist,
  distBord,
  forme,
  nuage,
  poly,
  proche,
  rect,
  RIEN,
  sphere,
  tourne,
  vies,
  type Dessin,
  type Ecart,
  type Vie,
  type VieDeTexte,
} from "@/lib/dessins/pinceaux";
import type { LotDeDessins, QuestionDessinee } from "@/lib/dessins/catalogue";

function lot(): LotDeDessins {
  const D: Record<string, Dessin> = {};
  const V: Record<string, Vie> = {};
  const VT: Record<string, VieDeTexte> = {};
  const derive = (couleur: Couleur, sens = 1) => (p: PointDuDessin, _i: number, t: number): Ecart | null => (p.c === couleur ? [sens * 2.2 * Math.sin(t * 0.7), 1.2 * Math.cos(t * 0.9), 1, 1] : null);

  /* Brasília : une ville neuve en forme d'avion, loin de la côte */
  const COTE: Pt[] = [[300, 10], [306, 60], [296, 110], [272, 160], [240, 200], [210, 236]];
  D.brasilia = (P) => {
    P.trace(COTE, { pas: 3, r: 0.8, c: "bleu" });
    P.semer((x, y) => x > 20 && y > 10 && y < 236 && distBord(x, y, [...COTE, [400, 236], [400, 10]]) > 0 && !dansPoly(x, y, [...COTE, [400, 236], [400, 10]]), [20, 10, 310, 236], { d: 3.2, r: 0.55, c: "pale", proba: () => 0.4 });
    P.etape("souffle");
    nuage(P, [268, 176], "rose", 26);
    P.texte(300, 206, "Rio", { aligne: "left", c: "rose", police: "sans", gras: true, taille: 14 });
    P.etape("goutte");
    P.ligne(120, 70, 120, 150, { pas: 2.2, r: 1, c: "encre", t0: 0, t1: 0.2 });
    P.trace(Array.from({ length: 21 }, (_, k) => { const u = (k - 10) / 10; return [120 + u * 64, 100 + 18 * u * u]; }), { pas: 2.2, r: 1, c: "encre", t0: 0.1, t1: 0.3 });
    P.etape("carillon");
    P.bille(120, 100, 6, "rose", 0);
    P.texte(120, 176, "Brasília", { c: "encre", police: "sans", gras: true, taille: 17 });
  };
  // Rio dérive ; la ville neuve et son avion flottent. Le même partage que la maquette, écrit sans détour.
  V.brasilia = (p, i, t) => (p.c === "rose" && p.x > 200 ? derive("rose")(p, i, t)! : p.c === "encre" || p.c === "rose" ? [0, 1.5 * Math.sin(t * 1.3), 1, 1] : RIEN);

  /* Ankara : la capitale au centre, pas Istanbul */
  const TURQUIE: Pt[] = [[30, 90], [70, 70], [140, 74], [220, 66], [300, 76], [336, 104], [322, 150], [260, 162], [190, 172], [120, 168], [70, 150], [40, 128]];
  D.ankara = (P) => {
    P.trace(TURQUIE, { ferme: true, pas: 3, r: 0.6, c: "gris" });
    P.etape("souffle");
    nuage(P, [52, 92], "rose", 30);
    P.texte(52, 46, "Istanbul", { c: "rose", police: "sans", gras: true, taille: 15 });
    P.etape("carillon");
    P.bille(170, 112, 7, "encre", 0);
    P.texte(170, 138, "Ankara", { c: "encre", police: "sans", gras: true, taille: 17 });
  };
  V.ankara = (p, i, t) => (p.c === "rose" ? [2 * Math.sin(t * 0.7), 1.2 * Math.cos(t * 0.9), 1, 1] : p.c === "encre" ? [0, 0, 1 + 0.2 * Math.sin(t * 3.2), 1] : [0, 0, 1, 1]);

  /* Le Kilimandjaro : un volcan seul dans la plaine */
  const CONE = [[70, 206], [158, 70], [202, 70], [290, 206]];
  D.kilimandjaro = (P) => {
    P.ligne(10, 206, 350, 206, { pas: 3.4, r: 0.7, c: "pale" });
    [[34, 196], [318, 198]].forEach(([x, y]) => { P.ligne(x, 206, x, y - 4, { pas: 2, r: 0.7, c: "gris" }); P.disque(x, y - 8, 8, { d: 1.6, r: 0.6, c: "vert", proba: () => 0.7 }); });
    P.etape("souffle");
    P.semer((x, y) => dansPoly(x, y, CONE), boite(CONE), { d: 1.7, r: (x) => 0.55 + 0.35 * borne((x - 150) / 140), c: (x) => (P.rng() < 0.3 * borne((x - 170) / 120) ? "encre" : "gris"), proba: (x, y) => 0.25 + 0.75 * borne((x - 140) / 150) * 0.8 + 0.2 * Math.exp(-distBord(x, y, CONE) / 3), t: (x, y) => (0.5 * (206 - y)) / 136 });
    P.etape("goutte");
    P.semer((x, y) => dansPoly(x, y, CONE) && y < 70 + 26 + 6 * Math.sin(x * 0.3), [140, 68, 220, 104], { d: 1.4, r: 0.7, c: "pale", proba: () => 0.9 });
    P.etape("carillon");
    P.texte(180, 46, "5 895 m", { c: "encre", police: "sans", gras: true, taille: 17 });
  };
  V.kilimandjaro = (p, i, t) => (p.c === "vert" ? [0, 0, 1 + 0.12 * Math.sin(t * 2 + p.x), 1] : p.c === "pale" && p.y < 110 ? [1.5 * Math.sin(t * 0.9 + p.x * 0.05), 0, 1, 1] : [0, 0, 1, 1]);

  /* La Loire : plus de 1 000 km */
  const fleuve = (P: Pinceau, y: number, long: number, c: Couleur, t0: number) => { for (let x = 40; x <= 40 + long; x += 1.6) P.point(x, y + 7 * Math.sin(x * 0.05 + y), 0.8 + 0.5 * P.rng(), c, t0 + (0.6 * (x - 40)) / long); };
  D.loire = (P) => {
    P.ligne(40, 40, 40, 200, { pas: 3.4, r: 0.6, c: "pale" });
    P.etape("souffle");
    fleuve(P, 80, 777 * 0.28, "gris", 0);
    P.texte(46, 108, "Seine : 777 km", { aligne: "left", c: "gris", police: "sans", gras: true, taille: 14 });
    P.etape("carillon");
    fleuve(P, 152, 1006 * 0.28, "bleu", 0);
    P.texte(46, 182, "Loire : 1 006 km", { aligne: "left", c: "bleu", police: "sans", gras: true, taille: 15 });
  };
  V.loire = vies.vague({ filtre: (p) => p.x > 42, v: 80, ampl: 0.8, large: 70 });

  /* Les fuseaux : la France en a douze */
  const FR = [0, 2, 3, 5, 7, 9, 11, 12, 13, 16, 19, 22];
  D.fuseaux = (P) => {
    P.cercle(180, 120, 66, { pas: 3, r: 0.6, c: "pale" });
    for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12; P.ligne(180 + 58 * Math.cos(a), 120 + 58 * Math.sin(a), 180 + 74 * Math.cos(a), 120 + 74 * Math.sin(a), { pas: 3, r: 0.5, c: "pale" }); }
    for (let k = 0; k < 11; k++) {
      P.etape("tic");
      const a = ((k + 3.5) * Math.PI) / 12;
      P.bille(180 + 48 * Math.cos(a), 120 + 48 * Math.sin(a), 4, "gris", 0);
    }
    P.texte(180, 120, "Russie : 11", { c: "gris", police: "sans", gras: true, taille: 13 });
    FR.forEach((k, j) => {
      P.etape(j === 11 ? "carillon" : "goutte");
      const a = ((k + 0.5) * Math.PI) / 12;
      P.bille(180 + 86 * Math.cos(a), 120 + 86 * Math.sin(a), 5.5, "rose", 0);
    });
    P.texte(330, 224, "France : 12", { aligne: "right", c: "rose", police: "sans", gras: true, taille: 15 });
  };
  V.fuseaux = vies.tourne(180, 120, { filtre: (p) => dist(p.x, p.y, 180, 120) > 40 && p.y < 210, v: 0.12 });

  /* L'Arctique : le plus petit océan */
  const OCEANS: ReadonlyArray<readonly [number, number, number, string?]> = [[80, 110, 59, "Pacifique"], [196, 80, 47], [290, 120, 39], [200, 180, 21], [306, 204, 17, "Arctique"]];
  D.arctique = (P) => {
    OCEANS.forEach(([x, y, R, nom], k) => {
      P.etape(k === 4 ? "carillon" : "souffle");
      P.disque(x, y, R, { d: R > 30 ? 2 : 1.5, r: (px, py) => 0.55 + 0.35 * borne(dist(px, py, x, y) / R), c: k === 4 ? "indigo" : "bleu", proba: (px, py) => 0.25 + 0.75 * borne(dist(px, py, x, y) / R) ** 2, t: (px, py) => (0.3 * dist(px, py, x, y)) / R });
      if (nom) P.texte(x, y + (k === 4 ? -28 : 0), nom, { c: k === 4 ? "indigo" : "encre", police: "sans", gras: true, taille: k === 4 ? 15 : 14 });
    });
  };
  V.arctique = (p, i, t) => { const k = proche(p.x, p.y, OCEANS.map(([x, y]) => [x, y])); const [x, y] = OCEANS[k]; return [...tourne(p, x, y, 0.12 * Math.sin(t * 0.8 + k)), 1, 1]; };

  /* Le Mont-Saint-Michel : le Couesnon l'a mis en Normandie */
  D.couesnon = (P) => {
    P.semer((x, y) => y < 70 + 6 * Math.sin(x * 0.05), [0, 10, 360, 80], { d: 2.6, r: 0.6, c: "bleu", proba: () => 0.45 });
    P.texte(70, 140, "Bretagne", { c: "gris", police: "sans", taille: 14 });
    P.texte(292, 140, "Normandie", { c: "gris", police: "sans", taille: 14 });
    P.etape("souffle");
    for (let y = 232; y > 70; y -= 1.4) P.point(178 + 16 * Math.sin(y * 0.07), y, 1, "bleu", (0.6 * (232 - y)) / 162);
    P.etape("carillon");
    const mont = [[206, 76], [224, 50], [232, 30], [236, 12], [240, 30], [248, 50], [266, 76]];
    P.semer((x, y) => dansPoly(x, y, mont), boite(mont), { d: 1.3, r: 0.7, c: (x) => (x > 236 ? "encre" : "gris"), proba: (x, y) => 0.3 + 0.7 * Math.exp(-distBord(x, y, mont) / 3) });
  };
  V.couesnon = vies.selon([(p) => p.c === "bleu" && p.y > 72, vies.vague({ axe: "y", v: -70, long: 240, ampl: 0.9, large: 120 })], [(p) => p.c === "bleu", vies.flotte({ ampl: 1.2, v: 1.4, onde: 0.05 })]);

  /* La Russie : presque deux fois le Canada */
  D.russie = (P) => {
    P.ligne(20, 210, 340, 210, { pas: 3.4, r: 0.6, c: "pale" });
    P.etape("souffle");
    aplat(P, rect(220, 90, 320, 210), "gris", { fond: 0.18, bord: 3 });
    P.texte(270, 226, "Canada", { c: "gris", police: "sans", gras: true, taille: 14 });
    P.etape("carillon");
    aplat(P, rect(30, 80, 160, 210).map(([x, y]) => [x, y === 80 ? 210 - 130 * Math.sqrt(17.1 / 9.98) * 100 / 130 : y]), "rose", { fond: 0.2, bord: 3 });
    P.texte(95, 226, "Russie", { c: "rose", police: "sans", gras: true, taille: 15 });
  };
  V.russie = vies.selon([(p) => p.c === "rose", vies.respire(95, 210, { ampl: 0.015 })], [(p) => p.c === "gris" && p.y < 209, vies.respire(270, 210, { ampl: 0.01, v: 1.3 })]);

  /* Les États-Unis : cinquante étoiles */
  const ETOILES_US: number[][] = [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) ETOILES_US.push([42 + c * 22 + (r % 2 ? 11 : 0), 40 + r * 11]);
  D.usa = (P) => {
    P.etape("souffle");
    for (let k = 0; k < 13; k++) {
      const y0 = 30 + k * 14;
      P.semer(() => true, [30, y0, 330, y0 + 13], { d: k % 2 ? 3 : 1.9, r: 0.7, c: k % 2 ? "pale" : "rouge", proba: () => (k % 2 ? 0.5 : 0.85), t: (x) => (0.4 * (x - 30)) / 300 });
    }
    P.semer(() => true, [30, 30, 162, 128], { d: 2.2, r: 0.75, c: "indigo", proba: () => 0.9 });
    ETOILES_US.forEach(([x, y], k) => { P.etape(k === 49 ? "carillon" : "tic"); P.point(x, y, 2.4, "pale"); });
  };
  V.usa = (p, i, t) => [0, 3 * Math.sin(t * 2 - p.x * 0.03) * ((p.x - 30) / 300), 1, 1];

  /* La mer Morte : 430 m sous le niveau de la mer */
  const fondMM = (x: number) => 60 + 140 * Math.exp(-(((x - 180) / 70) ** 2));
  D.mermorte = (P) => {
    P.ligne(10, 60, 350, 60, { pas: 4, r: 0.7, c: "bleu" });
    P.semer((x, y) => y > fondMM(x), [10, 60, 350, 240], { d: 2, r: 0.7, c: () => (P.rng() < 0.3 ? "orange" : "gris"), proba: (x, y) => 0.3 + 0.7 * Math.exp(-(y - fondMM(x)) / 5) });
    P.etape("souffle");
    P.semer((x, y) => y > 170 && y < fondMM(x) - 1, [100, 170, 260, 202], { d: 1.6, r: 0.75, c: "bleu", proba: () => 0.7 });
    P.etape("goutte");
    forme(P, (x, y) => ((x - 180) / 18) ** 2 + ((y - 168) / 5) ** 2 < 1 || dist(x, y, 202, 164) < 5, [160, 158, 210, 174], "rose", { d: 1, fond: 0.5 });
    P.etape("carillon");
    P.ligne(300, 62, 300, 180, { pas: 3, r: 0.8, c: "rose" });
    P.texte(306, 124, "−430 m", { aligne: "left", c: "rose", police: "sans", gras: true, taille: 16 });
  };
  V.mermorte = (p, i, t) => (p.c === "rose" && p.y < 178 && p.x < 215 ? [1.5 * Math.sin(t * 0.6), 1.2 * Math.sin(t * 1.5), 1, 1] : p.c === "bleu" && p.y > 165 ? [0, 0.8 * Math.sin(t * 2 + p.x * 0.1), 1, 1] : [0, 0, 1, 1]);

  /* La tour Eiffel : elle grandit au soleil */
  const TOUR = [[110, 220], [150, 150], [170, 80], [177, 30], [183, 30], [190, 80], [210, 150], [250, 220], [222, 220], [180, 180], [138, 220]];
  D.eiffel = (P) => {
    P.disque(306, 46, 22, { d: 1.6, r: 0.8, c: (x, y) => (P.rng() < dist(x, y, 306, 46) / 22 ? "orange" : "jaune") });
    P.etape("souffle");
    P.semer((x, y) => dansPoly(x, y, TOUR), boite(TOUR), { d: 1.5, r: 0.7, c: "encre", proba: (x, y) => 0.12 + 0.88 * Math.exp(-distBord(x, y, TOUR) / 2.5), t: (x, y) => (0.6 * (220 - y)) / 190 });
    for (const y of [150, 80]) P.ligne(180 - (220 - y) * 0.42, y, 180 + (220 - y) * 0.42, y, { pas: 2.2, r: 0.8, c: "encre" });
    P.etape("carillon");
    for (let y = 28; y > 12; y -= 2) P.point(180, y, 1.1, "rose");
    P.texte(196, 16, "+ 15 cm", { aligne: "left", c: "rose", police: "sans", gras: true, taille: 15 });
  };
  V.eiffel = (p, i, t) => (p.x > 280 ? [0, 0, 1 + 0.25 * Math.sin(t * 2 - dist(p.x, p.y, 306, 46) / 6), 1] : p.c === "rose" ? [0, 0, 1, 0.5 + 0.5 * Math.sin(t * 2)] : [0, -2 * ((220 - p.y) / 190) * (0.5 + 0.5 * Math.sin(t * 1.1)), 1, 1]);

  /* Le tour de la Terre : 40 000 km, à cause du mètre */
  D.meridien = (P) => {
    P.etape("souffle");
    sphere(P, 180, 120, 92, "bleu", "indigo", { d: 2.4 });
    P.ligne(88, 120, 272, 120, { pas: 3, r: 0.6, c: "pale" });
    P.etape("goutte");
    for (let a = -Math.PI / 2; a <= 0; a += 0.035) P.point(180 + 92 * Math.cos(a), 120 + 92 * Math.sin(a), 1.4, "rose", (0.4 * (a + Math.PI / 2)) / (Math.PI / 2));
    P.texte(270, 40, "10 000 km", { c: "rose", police: "sans", gras: true, taille: 15 });
    P.etape("carillon");
    P.cercle(180, 120, 100, { pas: 2.6, r: 1, c: "encre", t0: 0, t1: 0.5 });
    P.texte(180, 230, "× 4 = 40 000 km", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.meridien = vies.selon([(p) => p.c === "encre" && p.y < 222, vies.lueur(180, 120, { v: 0.3, ampl: 1 })], [(p) => p.c === "bleu" || p.c === "indigo", vies.tourne(180, 120, { v: 0.05 })]);

  /* Le mur de Berlin : 1989, deux cents ans après 1789 */
  const BRIQUES: number[][] = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) BRIQUES.push([30 + c * 34 + (r % 2 ? 17 : 0), 196 - r * 22]);
  const TROU = (x: number, y: number) => Math.abs(x - 186) < 40 && y < 210 - (40 - Math.abs(x - 186)) * 0.1 && y > 90;
  D.berlin = (P) => {
    P.ligne(10, 210, 350, 210, { pas: 3.4, r: 0.7, c: "pale" });
    for (let r = 0; r < 6; r++) {
      P.etape(r === 5 ? "goutte" : "tic");
      for (let c = 0; c < 9; c++) { const [x, y] = BRIQUES[r * 9 + c]; if (x > 340 || TROU(x, y)) continue; P.trace(rect(x - 15, y - 9, x + 15, y + 9), { ferme: true, pas: 2.6, r: 0.75, c: "gris", t0: 0, t1: 0.1 }); }
    }
    P.etape("carillon");
    [[170, 206, 0.3], [205, 204, -0.4], [188, 192, 0.1]].forEach(([x, y, a]) => P.trace(rect(x - 14, y - 7, x + 14, y + 7).map(([px, py]) => [x + (px - x) * Math.cos(a) - (py - y) * Math.sin(a), y + (px - x) * Math.sin(a) + (py - y) * Math.cos(a)]), { ferme: true, pas: 2.4, r: 0.8, c: "rose" }));
    P.texte(186, 56, "1989", { police: "titre", taille: 44, c: "rose" });
  };
  V.berlin = (p, i, t) => (p.c === "rose" ? [0, 0.8 * Math.sin(t * 3 + p.x * 0.1), 1, 1] : [0, 0, 1, 1]);
  VT.berlin = (tx, t) => [0, 0, 1, 1, 0.04 * Math.sin(t * 1.4)];

  /* Colomb : 1492 */
  const BATEAUX = [[220, 128], [256, 140], [290, 124]];
  D.colomb = (P) => {
    for (let r = 0; r < 4; r++) for (let x = 10; x < 350; x += 3.4) P.point(x, 156 + r * 18 + 3 * Math.sin(x * 0.08 + r), 0.6, "bleu");
    P.etape("tic");
    for (let x = 30; x < 200; x += 6) P.point(x, 150 - 10 * Math.sin((x - 30) / 54), 1, "gris", (0.4 * (x - 30)) / 170);
    BATEAUX.forEach(([x, y], k) => {
      P.etape(k === 2 ? "carillon" : "goutte");
      P.trace([[x - 16, y], [x + 16, y], [x + 10, y + 8], [x - 10, y + 8]], { ferme: true, pas: 1.8, r: 0.8, c: "encre" });
      P.semer((px, py) => px > x - 10 && px < x + 4 && py > y - 26 && py < y - 2 && px - (x - 10) < (py - (y - 26)) * 0.6 + 4, [x - 10, y - 26, x + 4, y - 2], { d: 1.2, r: 0.6, c: "rose" });
    });
    P.texte(110, 56, "1492", { police: "titre", taille: 44, c: "encre" });
  };
  V.colomb = (p, i, t) => { if (p.y > 152) return [0, 1.4 * Math.sin(t * 1.8 + p.x * 0.08), 1, 1]; if (p.x > 190 && p.y > 96) { const k = proche(p.x, p.y, BATEAUX); return [0, 2 * Math.sin(t * 1.6 + k * 1.3), 1, 1]; } return [0, 0, 1, 1]; };

  /* Gagarine : le premier, en 1961 */
  D.gagarine = (P) => {
    P.etape("souffle");
    sphere(P, 180, 120, 56, "bleu", "indigo");
    for (let q = 0; q < 4; q++) {
      P.etape("tic");
      for (let a = (q * Math.PI) / 2; a < ((q + 1) * Math.PI) / 2; a += 0.05) P.point(180 + 100 * Math.cos(a), 120 + 64 * Math.sin(a), 0.75, "gris", (0.15 * (a - (q * Math.PI) / 2)) / (Math.PI / 2));
    }
    P.etape("carillon");
    P.bille(280, 120, 5, "rose", 0);
    P.texte(180, 220, "1 tour, 108 minutes", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.gagarine = (p, i, t) => { if (p.c !== "rose") return [0, 0, 1, 1]; const a = t * 0.7, x = 180 + 100 * Math.cos(a) + (p.x - 280), y = 120 + 64 * Math.sin(a) + (p.y - 120); return [x - p.x, y - p.y, 1, 1]; };

  /* La grande pyramide : en tête pendant près de 4 000 ans */
  const PYR = [[70, 150], [150, 40], [230, 150]];
  D.pyramide = (P) => {
    P.etape("souffle");
    P.semer((x, y) => dansPoly(x, y, PYR), boite(PYR), { d: 1.5, r: (x) => 0.5 + 0.4 * borne((x - 150) / 80), c: (x) => (x > 150 && P.rng() < 0.4 ? "orange" : "jaune"), proba: (x, y) => (x > 150 ? 0.75 : 0.35) + 0.25 * Math.exp(-distBord(x, y, PYR) / 3), t: (x, y) => (0.5 * (150 - y)) / 110 });
    P.ligne(30, 190, 330, 190, { pas: 3.4, r: 0.6, c: "pale" });
    for (let k = 0; k < 39; k++) { P.etape("tic"); P.point(40 + k * 7.4, 190, 2, "orange"); }
    P.texte(40, 212, "−2560", { c: "gris", police: "sans", taille: 13 });
    P.etape("carillon");
    P.trace([[322, 190], [322, 150], [326, 120], [330, 150], [330, 190]], { pas: 2, r: 0.9, c: "encre" });
    P.texte(326, 212, "1311", { c: "encre", police: "sans", gras: true, taille: 14 });
  };
  V.pyramide = vies.vague({ filtre: (p) => p.c === "orange" && p.y > 185, v: 60, ampl: 0.8, large: 40 });

  /* Napoléon : né sur une île, mort sur une île */
  const ILES = [[70, 60, 16], [112, 92, 6], [282, 186, 12]];
  D.iles = (P) => {
    for (let k = 0; k < 160; k++) P.point(10 + P.rng() * 340, 10 + P.rng() * 220, 0.5, "pale");
    ILES.forEach(([x, y, R], k) => {
      if (k === 2) { P.etape("tic"); P.trace([[112, 92], [150, 150], [220, 176], [270, 184]], { pas: 6, r: 0.8, c: "gris", t0: 0, t1: 0.4 }); }
      P.etape(k === 2 ? "carillon" : "goutte");
      forme(P, (px, py) => ((px - x) / R) ** 2 + ((py - y) / (R * 0.7)) ** 2 < 1 + 0.25 * Math.sin(Math.atan2(py - y, px - x) * 3), [x - R * 1.2, y - R, x + R * 1.2, y + R], k === 2 ? "encre" : "vert", { d: 1.1, fond: 0.5 });
    });
    P.texte(70, 32, "Corse", { c: "vert", police: "sans", gras: true, taille: 14 });
    P.texte(282, 214, "Sainte-Hélène", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.iles = (p, i, t) => (p.c === "pale" ? [0, 0, 1 + 0.5 * Math.max(0, Math.sin(t * 1.5 + i)), 1] : p.c === "gris" ? [0, 0, 1, 0.5 + 0.5 * Math.sin(t * 2 - p.x * 0.04)] : [0, 0, 1, 1]);

  /* Les frères Wright : 37 m, moins que les ailes d'un A380 */
  D.wright = (P) => {
    P.etape("souffle");
    const avion = [[180, 30], [188, 60], [188, 104], [330, 140], [330, 152], [188, 136], [186, 196], [214, 214], [214, 222], [180, 214], [146, 222], [146, 214], [174, 196], [172, 136], [30, 152], [30, 140], [172, 104], [172, 60]];
    aplat(P, avion, "gris", { fond: 0.05, bord: 2.5, d: 2 });
    P.texte(180, 172, "A380 : 80 m", { c: "gris", police: "sans", taille: 13 });
    P.etape("carillon");
    const L = 300 * (37 / 80);
    for (let x = 180 - L / 2; x <= 180 + L / 2; x += 2.4) P.point(x, 120, 1.2, "rose", (0.4 * (x - 180 + L / 2)) / L);
    P.texte(180, 104, "37 m", { c: "rose", police: "sans", gras: true, taille: 16 });
  };
  V.wright = (p, i, t) => (p.c === "rose" && p.y > 110 ? [0, 0, 1, 0.35 + 0.65 * borne(1 - Math.abs(p.x - (180 + 70 * Math.sin(t * 0.9))) / 40)] : [0, 0, 1, 1]);

  /* Gutenberg : des caractères mobiles */
  D.gutenberg = (P) => {
    for (let r = 0; r < 5; r++) {
      P.etape("tic");
      for (let c = 0; c < 9; c++) { const x = 40 + c * 15, y = 50 + r * 22; P.trace(rect(x, y, x + 12, y + 18), { ferme: true, pas: 2, r: 0.5, c: "gris" }); P.semer(() => true, [x + 3, y + 4, x + 9, y + 14], { d: 1.2, r: 0.55, c: "encre", proba: () => 0.5 + 0.5 * P.rng() }); }
    }
    P.etape("carillon");
    aplat(P, rect(206, 40, 326, 200), "pale", { fond: 0, bord: 2, d: 2 });
    for (let k = 0; k < 12; k++) P.ligne(218, 56 + k * 12, 314 - (k % 4 === 3 ? 40 : 0), 56 + k * 12, { pas: 2, r: 0.7, c: "encre", t0: k * 0.02 });
    P.texte(180, 222, "vers 1450", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.gutenberg = (p, i, t) => (p.x < 180 && p.y < 170 ? [0, 2.5 * Math.max(0, Math.sin(t * 1.6)) ** 6, 1, 1] : [0, 0, 1, 1]);

  /* La Joconde : 77 × 53 cm, plus petite qu'on croit */
  const H170 = 190, CM = H170 / 170;
  D.joconde = (P) => {
    P.ligne(20, 220, 340, 220, { pas: 3.4, r: 0.6, c: "pale" });
    P.etape("souffle");
    forme(P, (x, y) => dist(x, y, 90, 44) < 13 || (x > 74 && x < 106 && y > 58 && y < 140) || (x > 77 && x < 89 && y >= 140 && y < 220) || (x > 91 && x < 103 && y >= 140 && y < 220), [70, 30, 110, 220], "gris", { d: 1.2, fond: 0 });
    P.texte(90, 232, "1,70 m", { c: "gris", police: "sans", taille: 12 });
    P.etape("carillon");
    const x0 = 210, y1 = 150, x1 = x0 + 53 * CM, y0 = y1 - 77 * CM;
    aplat(P, rect(x0, y0, x1, y1), "vert", { fond: 0.12, bord: 2, d: 1.5, c: () => (P.rng() < 0.3 ? "encre" : "vert") });
    forme(P, (x, y) => ((x - (x0 + x1) / 2) / 9) ** 2 + ((y - (y0 + 24)) / 12) ** 2 < 1 || (((x - (x0 + x1) / 2) / 24) ** 2 + ((y - (y1 - 4)) / 30) ** 2 < 1 && y < y1), [x0, y0, x1, y1], "orange", { d: 1.1, fond: 0.6, e: 1.6 });
    P.texte((x0 + x1) / 2, 174, "77 × 53 cm", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.joconde = vies.selon([(p) => p.c === "orange", vies.respire(240, 120, { ampl: 0.012, v: 0.8 })]);

  /* La boîte noire : orange */
  D.boitenoire = (P) => {
    P.etape("souffle");
    const face = rect(110, 90, 230, 190), dessus = [[110, 90], [150, 60], [270, 60], [230, 90]], cote = [[230, 90], [270, 60], [270, 160], [230, 190]];
    aplat(P, face, "orange", { fond: 0.35, bord: 3 });
    aplat(P, dessus, "orange", { fond: 0.15, bord: 2.5 });
    aplat(P, cote, "orange", { fond: 0.6, bord: 3, c: () => (P.rng() < 0.35 ? "rouge" : "orange") });
    P.etape("goutte");
    for (const y of [120, 160]) P.semer(() => true, [112, y, 228, y + 8], { d: 1.4, r: 0.7, c: "pale" });
    P.etape("carillon");
    P.texte(170, 214, "orange", { c: "orange", police: "sans", gras: true, taille: 18 });
  };
  V.boitenoire = (p, i, t) => (p.c === "pale" ? [0, 0, 1, 0.4 + 0.6 * Math.max(0, Math.sin(t * 3))] : [0, 0, 1, 1]);

  /* Le miel : il ne se périme pas */
  D.miel = (P) => {
    P.etape("souffle");
    const pot = [[120, 80], [240, 80], [252, 200], [108, 200]];
    aplat(P, pot, "jaune", { fond: 0.4, bord: 3, c: () => (P.rng() < 0.3 ? "orange" : "jaune") });
    P.trace(rect(130, 64, 230, 80), { ferme: true, pas: 2.4, r: 0.8, c: "encre" });
    P.etape("goutte");
    for (const [x, y] of [[156, 120], [180, 134], [204, 120], [168, 160], [192, 160]]) P.trace(poly(6, x, y, 12, Math.PI / 6), { ferme: true, pas: 2, r: 0.6, c: "orange" });
    P.etape("carillon");
    P.trace([[240, 82], [250, 96], [252, 110]], { pas: 2, r: 1.2, c: "orange" });
    P.texte(180, 224, "des milliers d'années", { c: "encre", police: "sans", gras: true, taille: 14 });
  };
  V.miel = (p, i, t) => (p.x > 238 && p.y > 80 && p.y < 120 ? [0, ((t * 20) % 30), 1, 1 - ((t * 20) % 30) / 30] : [0, 0, 1, 1]);

  /* Le kiwi : il vient de Chine */
  D.kiwi = (P) => {
    P.etape("souffle");
    P.disque(150, 120, 86, { d: 1.6, r: (x, y) => 0.5 + 0.4 * borne(dist(x, y, 150, 120) / 86), c: (x, y) => (dist(x, y, 150, 120) > 80 ? "orange" : P.rng() < 0.15 ? "jaune" : "vert"), proba: (x, y) => 0.3 + 0.7 * borne(dist(x, y, 150, 120) / 86) ** 1.5 });
    P.etape("goutte");
    P.disque(150, 120, 22, { d: 1.3, r: 0.6, c: "pale", proba: () => 0.9 });
    P.etape("carillon");
    for (let k = 0; k < 40; k++) { const a = (k * 2 * Math.PI) / 40, r = 32 + (k % 3) * 4; P.point(150 + r * Math.cos(a), 120 + r * Math.sin(a), 1.8, "encre"); }
    P.texte(290, 120, "Chine", { c: "rose", police: "sans", gras: true, taille: 18 });
  };
  V.kiwi = vies.tourne(150, 120, { filtre: (p) => p.c === "encre" || p.c === "pale", v: 0.15 });

  /* La tomate : un fruit, puisqu'elle a des pépins */
  D.tomate = (P) => {
    P.etape("souffle");
    P.disque(180, 124, 90, { d: 1.6, r: (x, y) => 0.5 + 0.4 * borne(dist(x, y, 180, 124) / 90), c: "rouge", proba: (x, y) => 0.2 + 0.8 * borne(dist(x, y, 180, 124) / 90) ** 2 + (Math.abs(Math.atan2(y - 124, x - 180) % (Math.PI / 2)) < 0.08 ? 0.6 : 0) });
    P.semer((x, y) => dist(x, y, 180, 34) < 12 && y < 34, [168, 22, 192, 34], { d: 1.2, r: 0.7, c: "vert" });
    [0, 1, 2, 3].forEach((k) => {
      P.etape(k === 3 ? "carillon" : "goutte");
      const a = Math.PI / 4 + (k * Math.PI) / 2, cx = 180 + 46 * Math.cos(a), cy = 124 + 46 * Math.sin(a);
      for (let j = 0; j < 7; j++) { const b = (j * 2 * Math.PI) / 7; P.point(cx + 14 * Math.cos(b), cy + 14 * Math.sin(b), 2, "jaune", j * 0.02); }
    });
    P.texte(180, 232, "des pépins = un fruit", { c: "encre", police: "sans", gras: true, taille: 14 });
  };
  V.tomate = vies.respire(180, 124, { ampl: 0.02, v: 1.4 });

  /* Mars : 687 jours pour un tour */
  const TERRE = [180, 62] as const, MARS = [86, 120] as const;
  D.mars687 = (P) => {
    P.disque(180, 120, 14, { d: 1.4, r: 0.8, c: (x, y) => (P.rng() < dist(x, y, 180, 120) / 14 ? "orange" : "jaune") });
    P.etape("tic");
    P.cercle(180, 120, 58, { pas: 3.2, r: 0.7, c: "bleu", t0: 0, t1: 0.4 });
    P.bille(TERRE[0], TERRE[1], 6, "bleu", 0.4);
    P.texte(180, 40, "Terre : 365 j", { c: "bleu", police: "sans", gras: true, taille: 13 });
    P.etape("carillon");
    P.cercle(180, 120, 94, { pas: 3.6, r: 0.7, c: "rouge", t0: 0, t1: 0.5 });
    P.bille(MARS[0], MARS[1], 5, "rouge", 0.5);
    P.texte(300, 214, "Mars : 687 j", { c: "rouge", police: "sans", gras: true, taille: 15 });
  };
  V.mars687 = (p, i, t) => {
    if (dist(p.x, p.y, ...TERRE) < 8) return [...tourne(p, 180, 120, -t * 0.6), 1, 1];
    if (dist(p.x, p.y, ...MARS) < 7) return [...tourne(p, 180, 120, (-t * 0.6) / 1.88), 1, 1];
    return [0, 0, 1, 1];
  };

  const QUESTIONS: QuestionDessinee[] = [
    { dessin: "brasilia", court: "Brasília", question: "Quelle est la capitale du Brésil ?", choix: ["Rio de Janeiro", "São Paulo", "Brasília", "Salvador"], bonne: "Brasília",
      info: "Elle a été bâtie de toutes pièces au centre du pays, inaugurée en 1960, et son plan a la forme d'un avion.",
      cle: ["BRASília", "BRASil"], phrase: "La capitale [porte le nom du pays] : Brasil, en portugais." },
    { dessin: "ankara", court: "Ankara", question: "Quelle est la capitale de la Turquie ?", choix: ["Istanbul", "Ankara", "Izmir", "Antalya"], bonne: "Ankara",
      info: "Atatürk l'a choisie en 1923, au cœur de l'Anatolie, loin de l'ancienne capitale impériale.",
      cle: ["Ankara", "au centre"], phrase: "Istanbul est la plus grande, mais [la capitale est au centre du pays]." },
    { dessin: "kilimandjaro", court: "Kilimandjaro", question: "Quel est le plus haut sommet d'Afrique ?", choix: ["Le mont Kenya", "Le Kilimandjaro", "Le Ruwenzori", "Le mont Cameroun"], bonne: "Le Kilimandjaro",
      info: "Il culmine à 5 895 m, et c'est un volcan isolé, pas le sommet d'une chaîne.",
      cle: ["5 895 m"], phrase: "Il se dresse [seul au milieu de la plaine], sans montagne autour." },
    { dessin: "loire", court: "La Loire", question: "Quel est le plus long fleuve de France ?", choix: ["La Seine", "La Loire", "Le Rhône", "La Garonne"], bonne: "La Loire",
      info: "Elle parcourt un peu plus de 1 000 km, du Massif central à l'Atlantique, sans jamais quitter la France.",
      cle: ["1 000 km"], phrase: "La Loire est [le seul fleuve français à passer les 1 000 km]." },
    { dessin: "fuseaux", court: "12 fuseaux", question: "Quel pays compte le plus de fuseaux horaires ?", choix: ["La Russie", "Les États-Unis", "La France", "La Chine"], bonne: "La France",
      info: "Avec ses territoires d'outre-mer, la France en compte douze, contre onze pour la Russie.",
      cle: ["12", "outre-mer"], phrase: "Grâce à l'outre-mer, [le soleil ne se couche jamais sur la France]." },
    { dessin: "arctique", court: "Arctique", question: "Quel est le plus petit océan ?", choix: ["L'océan Indien", "L'océan Arctique", "L'océan Austral", "L'océan Atlantique"], bonne: "L'océan Arctique",
      info: "Il est plus de dix fois plus petit que le Pacifique, et gelé une bonne partie de l'année.",
      cle: ["Arctique"], phrase: "Tout en haut du globe, [le plus petit est aussi le plus froid]." },
    { dessin: "couesnon", court: "Normandie", question: "Dans quelle région se trouve le Mont-Saint-Michel ?", choix: ["La Bretagne", "La Normandie", "Les Pays de la Loire", "L'Île-de-France"], bonne: "La Normandie",
      info: "La limite avec la Bretagne suit le Couesnon, qui se jette dans la baie juste à côté du Mont.",
      cle: ["Couesnon"], phrase: "« Le Couesnon dans sa folie [a mis le Mont en Normandie] » : le dicton dit tout." },
    { dessin: "russie", court: "Russie", question: "Quel est le plus grand pays du monde ?", choix: ["Le Canada", "La Chine", "La Russie", "Les États-Unis"], bonne: "La Russie",
      info: "Avec plus de 17 millions de km², elle couvre plus du dixième des terres émergées.",
      cle: ["17 M km²"], phrase: "Elle fait [presque deux fois le Canada], qui est pourtant deuxième." },
    { dessin: "usa", court: "50 États", question: "Combien d'États comptent les États-Unis ?", choix: ["48", "50", "51", "52"], bonne: "50",
      info: "Les derniers arrivés sont l'Alaska et Hawaï, tous deux en 1959.",
      cle: ["50", "étoiles"], phrase: "Sur le drapeau, [une étoile par État], et 13 bandes pour les 13 colonies du départ." },
    { dessin: "mermorte", court: "Mer Morte", question: "Quel est le point le plus bas des terres émergées ?", choix: ["La mer Caspienne", "La mer Morte", "La vallée de la Mort", "Le lac Baïkal"], bonne: "La mer Morte",
      info: "Sa rive est à environ 430 m sous le niveau de la mer, et elle baisse encore chaque année.",
      cle: ["−430 m"], phrase: "Mer [Morte] : si salée que presque rien n'y vit, et qu'on y flotte sans nager.", aVerifier: "rive ≈ −430 m, en baisse d'environ 1 m par an" },
    { dessin: "eiffel", court: "+15 cm", question: "De combien la tour Eiffel peut-elle grandir par une chaude journée d'été ?", choix: ["1 mm", "1 cm", "15 cm", "1 m"], bonne: "15 cm",
      info: "Le fer se dilate à la chaleur, et son sommet penche même un peu, à l'opposé du soleil.",
      cle: ["+15 cm", "au soleil"], phrase: "La Dame de fer [grandit au soleil], comme tout métal qui chauffe.", aVerifier: "jusqu'à 15 cm environ" },
    { dessin: "meridien", court: "40 000 km", question: "Combien mesure le tour de la Terre, environ ?", choix: ["4 000 km", "40 000 km", "400 000 km", "4 millions de km"], bonne: "40 000 km",
      info: "En 1791, on a défini le mètre comme un dix-millionième du quart de méridien : d'où ce compte presque rond.",
      cle: ["40 000 km"], phrase: "[Le mètre est né de la Terre] : 10 000 km du pôle à l'équateur, fois quatre." },
    { dessin: "berlin", court: "1989", question: "En quelle année le mur de Berlin est-il tombé ?", choix: ["1979", "1985", "1989", "1991"], bonne: "1989",
      info: "Le 9 novembre 1989, les gens de Berlin-Est ont pu passer à l'Ouest, et le mur a été abattu peu après.",
      cle: ["1789", "+ 200"], phrase: "[Deux cents ans après 1789], une autre révolution : 1989." },
    { dessin: "colomb", court: "1492", question: "En quelle année Christophe Colomb atteint-il l'Amérique ?", choix: ["1453", "1492", "1515", "1610"], bonne: "1492",
      info: "Il cherchait une route vers l'Inde par l'ouest, et a cru jusqu'au bout l'avoir trouvée.",
      cle: ["1492"], phrase: "En anglais, ça rime : [« In fourteen hundred ninety-two, Columbus sailed the ocean blue »]." },
    { dessin: "gagarine", court: "Gagarine", question: "Qui a été le premier être humain dans l'espace ?", choix: ["Neil Armstrong", "Youri Gagarine", "John Glenn", "Valentina Terechkova"], bonne: "Youri Gagarine",
      info: "Le 12 avril 1961, il fait un tour de la Terre en 108 minutes.",
      cle: ["1961", "108 min"], phrase: "[Huit ans avant les premiers pas sur la Lune] : 1961, puis 1969." },
    { dessin: "pyramide", court: "Pyramide", question: "Combien de temps la grande pyramide de Gizeh a-t-elle été la plus haute construction humaine ?", choix: ["100 ans", "500 ans", "1 000 ans", "Près de 4 000 ans"], bonne: "Près de 4 000 ans",
      info: "Elle a gardé le record jusqu'au XIVe siècle, quand la flèche d'une cathédrale anglaise l'a dépassée.",
      cle: ["≈ 3 800", "ans"], phrase: "Bâtie vers 2560 avant notre ère, [elle est restée en tête jusqu'en 1311].", aVerifier: "dépassée par la cathédrale de Lincoln vers 1311" },
    { dessin: "iles", court: "Sainte-Hélène", question: "Sur quelle île Napoléon est-il mort ?", choix: ["L'île d'Elbe", "Sainte-Hélène", "La Corse", "Malte"], bonne: "Sainte-Hélène",
      info: "Exilé par les Britanniques en plein Atlantique sud, il y meurt en 1821.",
      cle: ["île", "→ île"], phrase: "Une vie d'îles : [né en Corse, exilé à l'île d'Elbe, mort à Sainte-Hélène]." },
    { dessin: "wright", court: "12 secondes", question: "Combien de temps a duré le tout premier vol des frères Wright, en 1903 ?", choix: ["12 secondes", "2 minutes", "1 heure", "1 journée"], bonne: "12 secondes",
      info: "Ce jour-là, l'avion a parcouru 37 mètres.",
      cle: ["37 m", "12 s"], phrase: "Ce premier vol [tiendrait entre les ailes d'un Airbus A380], larges de 80 m." },
    { dessin: "gutenberg", court: "Gutenberg", question: "Qui a fait connaître l'imprimerie en Europe, vers 1450 ?", choix: ["Léonard de Vinci", "Gutenberg", "Galilée", "Érasme"], bonne: "Gutenberg",
      info: "Avec ses caractères mobiles en métal, on compose une page lettre par lettre, puis on réutilise les lettres.",
      cle: ["1450"], phrase: "Sa [Bible imprimée] compte parmi les tout premiers livres faits sur une presse en Europe." },
    { dessin: "joconde", court: "La Joconde", question: "Combien mesure la Joconde, sans son cadre ?", choix: ["30 × 20 cm", "77 × 53 cm", "1,5 × 1 m", "2 × 3 m"], bonne: "77 × 53 cm",
      info: "Elle est peinte sur un panneau de bois de peuplier, et se trouve au Louvre.",
      cle: ["77 × 53"], phrase: "Bien plus petite qu'on croit : [un peu moins qu'une affiche A1]." },
    { dessin: "boitenoire", court: "Boîte noire", question: "De quelle couleur est la « boîte noire » d'un avion ?", choix: ["Noire", "Orange", "Grise", "Blanche"], bonne: "Orange",
      info: "Elle enregistre les voix du cockpit et les données du vol, et résiste au feu comme aux chocs.",
      cle: ["orange"], phrase: "On la peint [orange vif pour la retrouver] dans les débris." },
    { dessin: "miel", court: "Le miel", question: "Lequel de ces aliments peut se garder presque indéfiniment ?", choix: ["Le pain", "Le miel", "Le fromage", "Le lait"], bonne: "Le miel",
      info: "Très sucré et pauvre en eau, il ne laisse pas pousser les microbes.",
      cle: ["miel"], phrase: "On a trouvé [du miel encore mangeable dans des tombes égyptiennes].", aVerifier: "miel des tombes égyptiennes encore comestible (souvent cité)" },
    { dessin: "kiwi", court: "Kiwi", question: "D'où vient le kiwi, à l'origine ?", choix: ["De Nouvelle-Zélande", "De Chine", "D'Australie", "Du Brésil"], bonne: "De Chine",
      info: "On l'appelait « groseille de Chine » ; la Nouvelle-Zélande l'a cultivé, puis rebaptisé comme son oiseau.",
      cle: ["Chine"], phrase: "Le piège est dans le nom : [le fruit vient de Chine], l'oiseau de Nouvelle-Zélande." },
    { dessin: "tomate", court: "Tomate", question: "Pour la botanique, qu'est-ce qu'une tomate ?", choix: ["Un légume", "Un fruit", "Une racine", "Une feuille"], bonne: "Un fruit",
      info: "Elle naît de la fleur et porte les graines : c'est la définition d'un fruit.",
      cle: ["pépins", "= fruit"], phrase: "[Elle a des pépins] : pour la botanique, c'est un fruit." },
    { dessin: "mars687", court: "687 jours", question: "Combien de jours dure une année sur Mars ?", choix: ["365", "500", "687", "1 000"], bonne: "687",
      info: "Plus loin du Soleil, Mars avance moins vite, sur une orbite plus longue.",
      cle: ["687 j", "≈ 2 ans"], phrase: "[Presque deux années terrestres] pour un seul tour de Mars." },
  ];
  return { DESSINS: D, VIES: V, VIES_TEXTE: VT, QUESTIONS };
}

export const LOT_03 = lot();
