/**
 * Lot 02 des dessins des questions — le.
 *
 * Porté de la maquette « Le truc qui reste » (Tony et Claude, 27 octobre
 * 2026) : chaque dessin, son animation une fois posé (`VIES`), et la
 * question qu'il illustre. Les questions ne sont pas encore dans la base de
 * Hyphe : voir lib/dessins/catalogue.ts.
 */

import type { Couleur, Pinceau, Son } from "@/lib/dessins/planche";
import {
  aplat,
  borne,
  dist,
  forme,
  poly,
  proche,
  rect,
  sphere,
  tourne,
  vies,
  type Dessin,
  type Vie,
  type VieDeTexte,
} from "@/lib/dessins/pinceaux";
import type { LotDeDessins, QuestionDessinee } from "@/lib/dessins/catalogue";

function lot(): LotDeDessins {
  const D: Record<string, Dessin> = {};
  const V: Record<string, Vie> = {};
  const VT: Record<string, VieDeTexte> = {};

  /* Le cœur : quatre cavités */
  const dansCoeur = (x: number, y: number) => { const nx = (x - 180) / 78, ny = -(y - 112) / 78; return (nx * nx + ny * ny - 1) ** 3 - nx * nx * ny ** 3 <= 0; };
  D.coeur = (P) => {
    P.semer(dansCoeur, [90, 20, 270, 200], { d: 2.4, r: 0.55, c: "pale", proba: () => 0.35 });
    ([[(x: number, y: number) => x < 177 && y < 98, "bleu"], [(x: number, y: number) => x > 183 && y < 98, "rouge"], [(x: number, y: number) => x < 177 && y > 104, "bleu"], [(x: number, y: number) => x > 183 && y > 104, "rouge"]] as const).forEach(([q, c]) => {
      P.etape("goutte");
      forme(P, (x, y) => dansCoeur(x, y) && q(x, y), [90, 20, 270, 200], c, { d: 1.6, fond: 0.32, t: () => P.rng() * 0.2 });
    });
    P.etape("carillon");
    P.texte(180, 222, "2 oreillettes + 2 ventricules", { c: "encre", police: "sans", gras: true, taille: 14 });
  };
  V.coeur = (p, i, t) => { const s = 0.04 * Math.max(0, Math.sin(t * 7.2)) ** 6; return [(p.x - 180) * s, (p.y - 112) * s, 1, 1]; };

  /* Le guépard : 110 contre 44 */
  D.guepard = (P) => {
    P.ligne(40, 40, 40, 200, { pas: 3.4, r: 0.6, c: "gris" });
    const k = 2.6;
    P.etape("souffle");
    P.semer(() => true, [41, 70, 40 + 44 * k, 96], { d: 1.6, r: 0.7, c: "gris", t: (x) => (0.5 * (x - 40)) / (44 * k) });
    P.texte(46 + 44 * k, 83, "Usain Bolt : 44", { aligne: "left", c: "gris", police: "sans", gras: true, taille: 14 });
    P.etape("carillon");
    P.semer(() => true, [41, 138, 40 + 110 * k, 164], { d: 1.5, r: (x) => 0.55 + 0.4 * ((x - 40) / (110 * k)), c: () => (P.rng() < 0.18 ? "encre" : "orange"), t: (x) => (0.6 * (x - 40)) / (110 * k) });
    P.texte(40 + 55 * k, 186, "guépard : 110 km/h", { c: "orange", police: "sans", gras: true, taille: 16 });
  };
  V.guepard = vies.selon([(p) => p.c === "orange" || p.c === "encre", vies.vague({ v: 160, ampl: 0.8, large: 60 })], [(p) => p.c === "gris" && p.x > 42, vies.vague({ v: 60, ampl: 0.5 })]);

  /* Le séquoia : plus haut que la statue de la Liberté */
  D.sequoia = (P) => {
    P.ligne(20, 220, 340, 220, { pas: 3.4, r: 0.6, c: "pale" });
    P.etape("souffle");
    P.semer((x, y) => Math.abs(x - 110) < 6 - (220 - y) * 0.015 && y > 20, [100, 20, 120, 220], { d: 1.3, r: 0.7, c: "encre", t: (x, y) => (0.5 * (220 - y)) / 200 });
    P.semer((x, y) => y > 22 && y < 150 && Math.abs(x - 110) < 6 + (y - 22) * 0.17, [80, 22, 140, 150], { d: 1.6, r: (x) => 0.55 + 0.35 * borne((x - 96) / 30), c: () => (P.rng() < 0.25 ? "encre" : "vert"), proba: (x) => 0.25 + 0.75 * borne((x - 100) / 30), t: (x, y) => 0.3 + (0.5 * (150 - y)) / 128 });
    P.etape("goutte");
    const o = { pas: 2.6, r: 0.75, c: "gris" as const };
    P.trace(rect(234, 160, 270, 220), { ferme: true, ...o });
    P.trace([[244, 160], [246, 98], [252, 86], [258, 98], [260, 160]], o);
    P.ligne(258, 98, 266, 62, o);
    P.point(267, 59, 2, "jaune");
    P.texte(252, 232, "Liberté : 93 m", { c: "gris", police: "sans", taille: 12 });
    P.etape("carillon");
    P.texte(126, 22, "116 m", { aligne: "left", c: "vert", police: "sans", gras: true, taille: 17 });
  };
  V.sequoia = vies.balance(110, 220, { filtre: (p) => p.x < 150 && p.y < 219, ampl: 0.018, v: 0.9 });

  /* L'abeille : deux gros yeux, trois petits */
  const OCELLES = [[164, 74], [180, 66], [196, 74]];
  D.abeille = (P) => {
    P.trace([[168, 62], [150, 30], [132, 22]], { pas: 2.4, r: 0.7, c: "encre" });
    P.trace([[192, 62], [210, 30], [228, 22]], { pas: 2.4, r: 0.7, c: "encre" });
    P.etape("souffle");
    forme(P, (x, y) => ((x - 180) / 66) ** 2 + ((y - 134) / 74) ** 2 < 1, [114, 60, 246, 208], "orange", { d: 1.8, fond: 0.25 });
    [[134, 124], [226, 124]].forEach(([x, y]) => {
      P.etape("goutte");
      P.semer((px, py) => ((px - x) / 26) ** 2 + ((py - y) / 44) ** 2 < 1, [x - 26, y - 44, x + 26, y + 44], { d: 1.5, r: (px, py) => 0.5 + 0.45 * borne(dist(px, py, x - 8, y - 14) / 40), c: "encre", proba: (px, py) => 0.3 + 0.7 * borne(dist(px, py, x - 8, y - 14) / 38) });
    });
    OCELLES.forEach(([x, y], k) => { P.etape(k === 2 ? "carillon" : "tic"); P.bille(x, y, 5, "encre", 0); });
    P.texte(180, 228, "2 + 3", { police: "titre", taille: 26, c: "rose" });
  };
  V.abeille = vies.selon([(p) => p.y < 64 && Math.abs(p.x - 180) > 10, (p, i, t) => [...tourne(p, p.x < 180 ? 168 : 192, 62, (p.x < 180 ? 1 : -1) * 0.1 * Math.sin(t * 3)), 1, 1]], [(p) => p.y < 82 && Math.abs(p.x - 180) < 22, vies.tour(OCELLES, { v: 2.5, ampl: 1.6 })]);

  /* L'autruche : l'œil plus gros que le cerveau */
  D.autruche = (P) => {
    P.etape("souffle");
    sphere(P, 120, 116, 52, "gris", "encre");
    P.disque(132, 112, 18, { d: 1.2, r: 0.8, c: "encre" });
    P.point(124, 104, 3, "pale");
    P.texte(120, 194, "œil", { c: "encre", police: "sans", gras: true, taille: 16 });
    P.etape("carillon");
    const cerveau = (x: number, y: number) => ((x - 262) / 36) ** 2 + ((y - 118) / 26) ** 2 < 1;
    forme(P, cerveau, [224, 90, 300, 146], "rose", { d: 1.3, fond: 0.2 });
    for (let k = 0; k < 4; k++) P.trace([[236 + k * 14, 100], [242 + k * 14, 112], [236 + k * 14, 126], [242 + k * 14, 136]], { pas: 2, r: 0.55, c: "rose" });
    P.texte(262, 168, "cerveau", { c: "rose", police: "sans", gras: true, taille: 16 });
  };
  V.autruche = vies.selon([(p) => p.x < 180, (p, i, t) => { const s = Math.max(0, Math.sin(t * 0.8)) ** 40; return [0, (116 - p.y) * s * 0.92, 1, 1]; }], [() => true, vies.respire(262, 118, { ampl: 0.03, v: 2 })]);

  /* La lumière : sept fois et demie le tour de la Terre */
  D.lumiere = (P) => {
    P.etape("souffle");
    sphere(P, 180, 120, 26, "bleu", "indigo");
    for (let k = 0; k < 8; k++) {
      const R = 38 + k * 9.5, fin = k === 7 ? Math.PI : 2 * Math.PI;
      P.etape(k === 7 ? "carillon" : "tic");
      const n = Math.round((R * fin) / 3.2);
      for (let j = 0; j <= n; j++) { const a = -Math.PI / 2 + (fin * j) / n; P.point(180 + R * Math.cos(a), 120 + R * Math.sin(a), 0.85, "jaune", (0.25 * j) / n); }
    }
    P.texte(300, 222, "7,5 tours en 1 s", { c: "encre", police: "sans", gras: true, taille: 14 });
  };
  V.lumiere = vies.lueur(180, 120, { filtre: (p) => p.c === "jaune", v: 1.1, ampl: 1.2 });

  /* Le fer : Fe, de ferrum */
  D.fer = (P) => {
    const U = (x: number, y: number) => { const d = dist(x, y, 180, 70); return (y <= 70 && d < 56 && d > 30) || (y > 70 && y < 118 && ((x > 124 && x < 150) || (x > 210 && x < 236))); };
    P.etape("souffle");
    forme(P, U, [122, 12, 238, 118], "rouge", { d: 1.6, fond: 0.3, c: (x, y) => (y > 104 ? "gris" : "rouge") });
    for (let k = 0; k < 5; k++) {
      P.etape(k === 4 ? "carillon" : "tic");
      const rx = 30 + k * 9, ry = 16 + k * 10;
      for (let a = 0.15; a < Math.PI - 0.15; a += 0.09) P.point(180 - rx * Math.cos(a), 120 + ry * Math.sin(a), 0.9, "encre", (0.2 * a) / Math.PI);
    }
    P.texte(180, 218, "Fe", { police: "titre", taille: 40, c: "encre" });
  };
  V.fer = vies.lueur(180, 120, { filtre: (p) => p.y > 120 && p.c === "encre", v: 0.6, ampl: 0.9 });

  /* Le sel : Na et Cl, rangés en cube */
  const RESEAU: number[][] = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) RESEAU.push([70 + i * 36, 50 + j * 36, (i + j) % 2]);
  D.sel = (P) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) P.point(70 + i * 36 + 14, 50 + j * 36 - 11, 3, "pale");
    for (let j = 0; j < 4; j++) {
      P.etape(j === 3 ? "carillon" : "goutte");
      for (let i = 0; i < 6; i++) { const [x, y, na] = RESEAU[j * 6 + i]; P.bille(x, y, na ? 6 : 10, na ? "violet" : "vert", i * 0.03); if (i < 5) P.ligne(x + (na ? 8 : 12), y, x + 36 - (na ? 12 : 8), y, { pas: 3, r: 0.5, c: "gris" }); }
    }
    P.texte(180, 210, "NaCl", { police: "titre", taille: 34, c: "encre" });
  };
  V.sel = (p, i, t) => { if (p.y > 180) return [0, 0, 1, 1]; const k = proche(p.x, p.y, RESEAU); return [0.9 * Math.sin(t * 5 + k * 1.7), 0.9 * Math.cos(t * 4.3 + k * 2.3), 1, 1]; };

  /* Le diamant : le même carbone que le crayon */
  const GEMME = [[60, 86], [86, 62], [134, 62], [160, 86], [110, 164]];
  D.diamant = (P) => {
    P.etape("souffle");
    aplat(P, GEMME, "bleu", { fond: 0.12, bord: 3, d: 1.5 });
    [[[60, 86], [160, 86]], [[86, 62], [98, 86]], [[134, 62], [122, 86]], [[98, 86], [110, 164]], [[122, 86], [110, 164]]].forEach(([A, B]) => P.ligne(A[0], A[1], B[0], B[1], { pas: 2.6, r: 0.6, c: "bleu", t0: 0.2, t1: 0.4 }));
    P.etape("goutte");
    aplat(P, [[226, 80], [300, 80], [300, 150], [226, 150]], "jaune", { fond: 0.2, bord: 3 });
    aplat(P, [[226, 80], [300, 80], [263, 40]], "orange", { fond: 0.3, bord: 3 });
    P.disque(263, 48, 7, { d: 1, r: 0.7, c: "encre" });
    P.etape("carillon");
    P.texte(193, 112, "=", { police: "titre", taille: 34, c: "gris" });
    P.texte(180, 206, "carbone", { c: "encre", police: "sans", gras: true, taille: 18 });
  };
  V.diamant = vies.selon([(p) => p.x < 170, vies.lueur(110, 100, { v: 0.5, ampl: 1 })]);

  /* Le Soleil : surtout de l'hydrogène */
  D.hydrogene = (P) => {
    for (let i = 0; i < 100; i++) {
      const R = 9.4 * Math.sqrt(i + 0.5), a = i * 2.39996;
      P.etape(i === 99 ? "carillon" : i < 73 ? "tic" : "goutte");
      P.bille(118 + R * Math.cos(a), 120 + R * Math.sin(a), 4.3, i < 73 ? "jaune" : i < 98 ? "orange" : "rouge", 0);
    }
    P.texte(240, 96, "73 % hydrogène", { aligne: "left", c: "orange", police: "sans", gras: true, taille: 15 });
    P.texte(240, 144, "25 % hélium", { aligne: "left", c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.hydrogene = vies.selon([(p) => p.x < 225, vies.tourne(118, 120, { v: 0.12 })]);

  /* Les dents de lait : 20, puis 32 */
  const arcade = (P: Pinceau, cx: number, n: number, R: number, son: Son, c: Couleur) => {
    for (let k = 0; k < n; k++) {
      const haut = k < n / 2, j = haut ? k : k - n / 2, a = Math.PI - 0.25 - ((Math.PI - 0.5) * j) / (n / 2 - 1);
      P.etape(son);
      P.bille(cx + R * Math.cos(a), (haut ? 104 : 136) - (haut ? 1 : -1) * R * 0.72 * Math.sin(a), n > 20 ? 4.4 : 5, c, 0);
    }
  };
  D.lait = (P) => {
    arcade(P, 92, 20, 62, "tic", "rose");
    P.texte(92, 120, "20", { police: "titre", taille: 28, c: "rose" });
    arcade(P, 264, 32, 78, "tic", "encre");
    P.texte(264, 120, "32", { police: "titre", taille: 28, c: "encre" });
    P.etape("carillon");
    P.texte(180, 224, "+ 12 molaires", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.lait = (p, i, t) => { if (p.y > 200) return [0, 0, 1, 1]; const c = Math.max(0, Math.sin(t * 1.6 + (p.x > 180 ? 1.2 : 0))) ** 12; return [0, (p.y < 120 ? 1 : -1) * 3 * c, 1, 1]; };

  /* Le sang : cinq litres */
  const BOUTEILLES = [60, 120, 180, 240, 300];
  D.sang = (P) => {
    BOUTEILLES.forEach((x) => P.trace([[x - 6, 52], [x - 6, 70], [x - 20, 86], [x - 20, 190], [x + 20, 190], [x + 20, 86], [x + 6, 70], [x + 6, 52]], { pas: 2.8, r: 0.6, c: "gris" }));
    BOUTEILLES.forEach((x, k) => {
      P.etape(k === 4 ? "carillon" : "goutte");
      P.semer((px, py) => py > 96 && py < 188 && Math.abs(px - x) < 17, [x - 18, 96, x + 18, 188], { d: 1.6, r: (px, py) => 0.55 + 0.35 * ((py - 96) / 92), c: "rouge", proba: (px) => 0.4 + 0.6 * borne(Math.abs(px - x) / 17) ** 2, t: (px, py) => (0.4 * (188 - py)) / 92 });
    });
    P.texte(180, 220, "≈ 5 litres", { c: "rouge", police: "sans", gras: true, taille: 17 });
  };
  V.sang = (p, i, t) => (p.c === "rouge" && p.y < 108 ? [0, 1.2 * Math.sin(t * 2.2 + p.x * 0.15), 1, 1] : [0, 0, 1, 1]);

  /* Le crabe : huit pattes et deux pinces */
  D.crabe = (P) => {
    P.etape("souffle");
    sphere(P, 180, 128, 46, "orange", "rouge");
    P.ligne(166, 86, 160, 66, { pas: 2, r: 0.7, c: "encre" }); P.ligne(194, 86, 200, 66, { pas: 2, r: 0.7, c: "encre" });
    P.point(160, 64, 2.6, "encre"); P.point(200, 64, 2.6, "encre");
    for (let k = 0; k < 4; k++) [-1, 1].forEach((s) => {
      P.etape("tic");
      P.trace([[180 + s * 40, 130 + k * 9], [180 + s * (78 + k * 4), 112 + k * 16], [180 + s * (96 + k * 6), 150 + k * 18]], { pas: 2.4, r: 0.85, c: "rouge", t0: 0, t1: 0.15 });
    });
    [-1, 1].forEach((s) => {
      P.etape("goutte");
      P.trace([[180 + s * 34, 98], [180 + s * 64, 70], [180 + s * 80, 46]], { pas: 2.4, r: 1, c: "rouge", t0: 0, t1: 0.15 });
      P.disque(180 + s * 86, 38, 12, { d: 1.4, r: 0.75, c: "rouge", proba: (x, y) => (dist(x, y, 180 + s * 92, 30) < 7 ? 0 : 1) });
    });
    P.etape("carillon");
    P.texte(180, 226, "8 + 2", { police: "titre", taille: 28, c: "rose" });
  };
  V.crabe = (p, i, t) => (p.y > 210 ? [0, 0, 1, 1] : [4 * Math.sin(t * 1.4) + (Math.abs(p.x - 180) > 60 ? 0.8 * Math.sin(t * 8 + p.y * 0.1) : 0), 0, 1, 1]);

  /* Le dromadaire : une bosse, comme un D couché */
  const chameau = (P: Pinceau, x0: number, bosses: number[], c: Couleur) => {
    const corps = (x: number, y: number) => (x > x0 && x < x0 + 100 && y > 112 && y < 140) || bosses.some((b) => dist(x, y, x0 + b, 114) < 20 && y < 114);
    forme(P, corps, [x0, 90, x0 + 102, 142], c, { d: 1.4, fond: 0.3 });
    [x0 + 10, x0 + 28, x0 + 74, x0 + 92].forEach((x) => P.ligne(x, 140, x, 186, { pas: 2.4, r: 0.8, c }));
    P.trace([[x0 + 100, 120], [x0 + 112, 96], [x0 + 116, 78], [x0 + 128, 78]], { pas: 2.2, r: 1, c });
  };
  D.dromadaire = (P) => {
    P.ligne(20, 188, 340, 188, { pas: 3.4, r: 0.6, c: "pale" });
    P.etape("souffle");
    chameau(P, 30, [50], "orange");
    P.etape("souffle");
    chameau(P, 196, [34, 70], "gris");
    P.etape("goutte");
    P.texte(86, 220, "D", { police: "titre", taille: 38, c: "orange" });
    P.etape("carillon");
    P.texte(252, 220, "B", { police: "titre", taille: 38, c: "gris" });
  };
  V.dromadaire = vies.selon([(p) => p.y < 187, (p, i, t) => [0, 1.6 * Math.sin(t * 2.4 + (p.x > 180 ? 1.6 : 0)), 1, 1]]);

  /* L'étoile de mer : cinq bras */
  const BRAS = poly(5, 180, 120, 92, -Math.PI / 2);
  D.etoiledemer = (P) => {
    P.etape("souffle");
    P.disque(180, 120, 24, { d: 1.5, r: 0.75, c: "orange" });
    BRAS.forEach(([x, y], k) => {
      P.etape(k === 4 ? "carillon" : "goutte");
      P.semer((px, py) => { const u = ((px - 180) * (x - 180) + (py - 120) * (y - 120)) / (92 * 92), d = Math.abs((px - 180) * (y - 120) - (py - 120) * (x - 180)) / 92; return u > 0 && u < 1 && d < 20 * (1 - u) + 2; }, [Math.min(180, x) - 22, Math.min(120, y) - 22, Math.max(180, x) + 22, Math.max(120, y) + 22], { d: 1.5, r: 0.7, c: () => (P.rng() < 0.15 ? "rouge" : "orange"), t: (px, py) => (0.3 * dist(px, py, 180, 120)) / 92 });
    });
    for (let k = 0; k < 30; k++) { const a = P.rng() * 2 * Math.PI, r = P.rng() * 60; P.point(180 + r * Math.cos(a), 120 + r * Math.sin(a), 1.5, "jaune", 0.2); }
  };
  V.etoiledemer = (p, i, t) => { const k = proche(p.x, p.y, BRAS); return [...tourne(p, 180, 120, 0.05 * Math.sin(t * 1.3 + k * 1.2) * borne(dist(p.x, p.y, 180, 120) / 90)), 1, 1]; };

  /* L'éléphante : vingt-deux mois */
  D.elephant = (P) => {
    for (let k = 0; k < 22; k++) {
      P.etape("tic");
      const x = 40 + (k % 11) * 28, y = 46 + Math.floor(k / 11) * 34;
      P.trace(rect(x - 10, y - 12, x + 10, y + 12), { ferme: true, pas: 2.4, r: 0.6, c: "gris" });
      P.disque(x, y + 2, 6, { d: 1.3, r: 0.7, c: "indigo" });
    }
    P.texte(180, 104, "éléphante : 22 mois", { c: "indigo", police: "sans", gras: true, taille: 15 });
    for (let k = 0; k < 9; k++) {
      P.etape(k === 8 ? "carillon" : "goutte");
      const x = 40 + k * 28, y = 150;
      P.trace(rect(x - 10, y - 12, x + 10, y + 12), { ferme: true, pas: 2.4, r: 0.6, c: "gris" });
      P.disque(x, y + 2, 6, { d: 1.3, r: 0.7, c: "rose" });
    }
    P.texte(40, 186, "humain : 9", { aligne: "left", c: "rose", police: "sans", gras: true, taille: 15 });
  };
  V.elephant = (p, i, t) => { if (p.y > 170) return [0, 0, 1, 1]; const k = p.y < 132 ? Math.round((p.x - 40) / 28) + 11 * Math.round((p.y - 46) / 34) : -1; return [0, 0, k === Math.floor(t * 4) % 22 ? 1.7 : 1, 1]; };

  /* Le flamant : rose de ce qu'il mange */
  D.flamant = (P) => {
    P.ligne(20, 204, 340, 204, { pas: 3, r: 0.7, c: "bleu" });
    P.etape("souffle");
    const corps = (x: number, y: number) => ((x - 170) / 46) ** 2 + ((y - 100) / 24) ** 2 < 1;
    forme(P, corps, [124, 76, 216, 124], "gris", { d: 1.6, fond: 0.2 });
    P.trace([[208, 92], [226, 70], [222, 40], [206, 30], [196, 40], [204, 52]], { pas: 2.2, r: 1.1, c: "gris" });
    P.ligne(170, 124, 172, 204, { pas: 2.4, r: 0.9, c: "gris" });
    P.trace([[168, 150], [150, 164], [168, 172]], { pas: 2.4, r: 0.8, c: "gris" });
    [[260, 214], [100, 216], [300, 220]].forEach(([x, y]) => {
      P.etape("goutte");
      P.trace([[x - 8, y], [x, y - 5], [x + 8, y - 1], [x + 4, y + 4]], { pas: 1.6, r: 0.9, c: "rose" });
    });
    P.texte(300, 232, "crevettes", { c: "rose", police: "sans", taille: 12 });
    P.etape("carillon");
    P.semer(corps, [124, 76, 216, 124], { d: 1.8, r: 0.8, c: "rose", proba: () => 0.8 });
    P.trace([[208, 92], [226, 70], [222, 40], [206, 30]], { pas: 3, r: 1, c: "rose" });
  };
  V.flamant = vies.balance(172, 204, { filtre: (p) => p.y < 203 && p.x < 240 && p.x > 110, ampl: 0.025, v: 1.1 });

  /* Le colibri : cinquante battements par seconde */
  D.colibri = (P) => {
    P.etape("souffle");
    forme(P, (x, y) => ((x - 180) / 34) ** 2 + ((y - 130) / 16) ** 2 < 1 || dist(x, y, 214, 118) < 11, [144, 104, 228, 148], "vert", { d: 1.3, fond: 0.35 });
    P.ligne(224, 118, 270, 112, { pas: 2, r: 0.8, c: "encre" });
    P.trace([[148, 132], [120, 146], [128, 132], [114, 126]], { pas: 2, r: 0.8, c: "vert" });
    for (let k = 0; k < 6; k++) {
      P.etape(k === 5 ? "carillon" : "tic");
      const a = -Math.PI / 2 - 0.9 + k * 0.36;
      P.trace([[176, 120], [176 + 74 * Math.cos(a), 120 + 74 * Math.sin(a) * 0.9]], { pas: 2.2, r: 0.9 - k * 0.06, c: k === 5 ? "encre" : "pale" });
    }
    P.texte(180, 212, "≈ 50 battements par seconde", { c: "encre", police: "sans", gras: true, taille: 14 });
  };
  V.colibri = (p, i, t) => (p.y < 120 ? [...tourne(p, 176, 120, 0.25 * Math.sin(t * 22)), 1, 1] : [0, 1.2 * Math.sin(t * 3), 1, 1]);

  /* La tortue géante : plus de 150 ans */
  D.tortue = (P) => {
    P.etape("souffle");
    const carapace = (x: number, y: number) => y < 96 && ((x - 120) / 70) ** 2 + ((y - 96) / 52) ** 2 < 1;
    forme(P, carapace, [50, 44, 190, 96], "vert", { d: 1.6, fond: 0.25 });
    for (const [x, y] of [[96, 74], [124, 66], [150, 76], [110, 88], [138, 88]]) P.trace(poly(6, x, y, 9), { ferme: true, pas: 2, r: 0.55, c: "encre" });
    forme(P, (x, y) => dist(x, y, 196, 88) < 12, [184, 76, 208, 100], "gris", { d: 1.2 });
    [70, 98, 140, 168].forEach((x) => P.ligne(x, 96, x - 4, 110, { pas: 2, r: 1, c: "gris" }));
    P.etape("tic");
    for (let k = 0; k < 80; k++) P.point(30 + k * 2, 150, 0.9, "rose", k * 0.004);
    P.texte(30, 166, "humain : 80 ans", { aligne: "left", c: "rose", police: "sans", gras: true, taille: 13 });
    P.etape("carillon");
    for (let k = 0; k < 150; k++) P.point(30 + k * 2, 196, 0.9, "vert", k * 0.004);
    P.texte(330, 214, "tortue : 150 ans", { aligne: "right", c: "vert", police: "sans", gras: true, taille: 13 });
  };
  V.tortue = vies.selon([(p) => p.x > 184 && p.y < 102, (p, i, t) => [2 * Math.sin(t * 0.7), 0, 1, 1]], [(p) => p.y > 140 && p.y < 200, vies.vague({ v: 50, ampl: 0.9, large: 30 })]);

  /* L'étrier : le plus petit os, plus petit qu'un grain de riz */
  D.etrier = (P) => {
    for (let k = 0; k < 3; k++) P.trace(Array.from({ length: 12 }, (_, j) => { const a = -0.7 + (1.4 * j) / 11; return [40 + (12 + k * 10) * Math.cos(a), 110 + (12 + k * 10) * Math.sin(a)]; }), { pas: 2.6, r: 0.55, c: "pale" });
    P.etape("souffle");
    forme(P, (x, y) => { const d = dist(x, y, 130, 112); return (y < 112 && d < 34 && d > 25) || (y >= 110 && y < 120 && x > 92 && x < 168); }, [92, 76, 168, 120], "rose", { d: 1.2, fond: 0.3 });
    P.texte(130, 144, "étrier : 3 mm", { c: "rose", police: "sans", gras: true, taille: 14 });
    P.etape("carillon");
    forme(P, (x, y) => ((x - 272) / 64) ** 2 + ((y - 112) / 26) ** 2 < 1, [206, 84, 338, 140], "pale", { d: 1.5, fond: 0.4, c: () => (P.rng() < 0.3 ? "gris" : "pale") });
    P.texte(272, 160, "grain de riz : 7 mm", { c: "gris", police: "sans", taille: 13 });
  };
  V.etrier = vies.selon([(p) => p.c === "pale" && p.x < 80, vies.vague({ v: 30, ampl: 1.2, long: 80, large: 40 })], [(p) => p.c === "rose", (p, i, t) => [0.7 * Math.sin(t * 16), 0, 1, 1]]);

  /* Le pouls : soixante-dix par minute */
  D.pouls = (P) => {
    P.ligne(20, 140, 340, 140, { pas: 3, r: 0.6, c: "pale" });
    for (let k = 0; k < 7; k++) {
      const x = 40 + k * 44;
      P.etape(k === 6 ? "carillon" : "goutte");
      P.trace([[x - 14, 140], [x - 6, 132], [x - 2, 140], [x + 2, 70], [x + 7, 160], [x + 11, 140], [x + 22, 128], [x + 30, 140]], { pas: 1.8, r: 1, c: "rouge", t0: 0, t1: 0.2 });
    }
    P.texte(180, 204, "≈ 70 par minute", { c: "rouge", police: "sans", gras: true, taille: 17 });
  };
  V.pouls = vies.vague({ filtre: (p) => p.y < 170, v: 120, ampl: 1, large: 120 });

  /* Les cheveux : un centimètre par mois */
  D.cheveux = (P) => {
    P.ligne(30, 160, 330, 160, { pas: 3, r: 0.7, c: "gris" });
    for (let k = 0; k <= 12; k++) P.ligne(30 + k * 25, 160, 30 + k * 25, k % 6 ? 168 : 174, { pas: 2, r: 0.6, c: "gris" });
    for (let k = 0; k < 12; k++) {
      P.etape(k === 11 ? "carillon" : "tic");
      const x0 = 30 + k * 25;
      for (let j = 0; j <= 10; j++) { const x = x0 + j * 2.5; P.point(x, 128 + 8 * Math.sin(x * 0.045), 1.1, "encre", j * 0.01); }
    }
    P.texte(180, 200, "1 cm par mois, 12 cm par an", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.cheveux = (p, i, t) => (p.y < 145 ? [0, 3 * Math.sin(t * 1.4 - p.x * 0.03) * ((p.x - 30) / 300), 1, 1] : [0, 0, 1, 1]);

  /* L'eau du corps : soixante pour cent */
  const silhouette = (x: number, y: number) => dist(x, y, 180, 40) < 18 || (x > 154 && x < 206 && y > 62 && y < 136) || (x > 138 && x < 152 && y > 66 && y < 132) || (x > 208 && x < 222 && y > 66 && y < 132) || (x > 158 && x < 177 && y >= 136 && y < 214) || (x > 183 && x < 202 && y >= 136 && y < 214);
  const NIVEAU = 214 - 0.6 * (214 - 22);
  D.eaucorps = (P) => {
    P.etape("souffle");
    forme(P, silhouette, [134, 20, 226, 216], "gris", { d: 1.3, fond: 0, e: 2.2 });
    P.etape("carillon");
    P.semer((x, y) => silhouette(x, y) && y > NIVEAU, [134, NIVEAU, 226, 216], { d: 1.7, r: 0.75, c: "bleu", proba: () => 0.7, t: (x, y) => (0.6 * (214 - y)) / (214 - NIVEAU) });
    P.ligne(232, NIVEAU, 252, NIVEAU, { pas: 2, r: 0.8, c: "bleu" });
    P.texte(258, NIVEAU, "60 %", { aligne: "left", police: "titre", taille: 30, c: "bleu" });
  };
  V.eaucorps = (p, i, t) => (p.c === "bleu" && p.y < NIVEAU + 6 ? [0, 1.4 * Math.sin(t * 2.4 + p.x * 0.18), 1, 1] : [0, 0, 1, 1]);

  /* L'argent : meilleur conducteur que le cuivre */
  D.argent = (P) => {
    P.ligne(40, 40, 40, 190, { pas: 3.4, r: 0.6, c: "pale" });
    P.etape("souffle");
    P.semer(() => true, [41, 132, 40 + 270, 156], { d: 1.5, r: 0.7, c: "orange", t: (x) => (0.6 * (x - 40)) / 270 });
    P.texte(46, 174, "cuivre : 100", { aligne: "left", c: "orange", police: "sans", gras: true, taille: 14 });
    P.etape("carillon");
    P.semer(() => true, [41, 70, 40 + 284, 94], { d: 1.4, r: (x, y) => 0.55 + 0.35 * borne((y - 70) / 24), c: (x, y) => (y < 78 ? "pale" : "gris"), t: (x) => (0.6 * (x - 40)) / 284 });
    P.texte(46, 112, "argent : 105", { aligne: "left", c: "encre", police: "sans", gras: true, taille: 14 });
  };
  V.argent = vies.vague({ filtre: (p) => p.x > 42 && (p.y < 98 || (p.y > 128 && p.y < 160)), v: 140, ampl: 0.8, large: 50 });

  /* L'année-lumière : une distance */
  D.anneelumiere = (P) => {
    P.ligne(70, 140, 340, 140, { pas: 4, r: 0.55, c: "pale" });
    P.etape("souffle");
    P.disque(42, 140, 24, { d: 1.6, r: (x, y) => 0.95 - (0.35 * dist(x, y, 42, 140)) / 24, c: (x, y) => (P.rng() < dist(x, y, 42, 140) / 24 ? "orange" : "jaune") });
    for (let k = 0; k < 12; k++) {
      P.etape(k === 11 ? "carillon" : "tic");
      const x0 = 74 + k * 22;
      for (let j = 0; j < 7; j++) P.point(x0 + j * 3, 140, 1.3, "jaune", j * 0.01);
      if (k % 3 === 2) P.ligne(x0 + 20, 132, x0 + 20, 148, { pas: 2, r: 0.6, c: "gris" });
    }
    P.texte(206, 106, "1 an de trajet", { c: "encre", police: "sans", gras: true, taille: 15 });
    P.texte(206, 176, "≈ 9 500 milliards de km", { c: "orange", police: "sans", gras: true, taille: 15 });
  };
  V.anneelumiere = vies.vague({ filtre: (p) => p.c === "jaune" && p.x > 70, v: 110, ampl: 1.6, large: 40 });

  const QUESTIONS: QuestionDessinee[] = [
    { dessin: "coeur", court: "4 cavités", question: "Combien de cavités compte le cœur humain ?", choix: ["2", "3", "4", "6"], bonne: "4",
      info: "Deux oreillettes reçoivent le sang, deux ventricules le renvoient : à droite vers les poumons, à gauche vers le corps.",
      cle: ["2 × 2", "4"], phrase: "[Deux étages et deux côtés] : en haut on reçoit, en bas on pousse." },
    { dessin: "guepard", court: "Guépard", question: "Quel est l'animal terrestre le plus rapide ?", choix: ["Le lion", "Le guépard", "L'antilope", "Le lévrier"], bonne: "Le guépard",
      info: "Il pointe à environ 110 km/h, mais ne tient ce sprint qu'une trentaine de secondes.",
      cle: ["110 km/h"], phrase: "Le guépard est [un sprinteur, pas un marathonien] : il s'épuise en moins d'une minute.", aVerifier: "110 km/h ; sprint d'une trentaine de secondes" },
    { dessin: "sequoia", court: "Séquoia", question: "Quel arbre détient le record de hauteur ?", choix: ["Le baobab", "Le séquoia", "L'eucalyptus", "Le chêne"], bonne: "Le séquoia",
      info: "Le plus haut connu, surnommé Hyperion, mesure environ 116 m, en Californie.",
      cle: ["116 m"], phrase: "Il dépasse [la statue de la Liberté, socle compris], qui fait 93 m.", aVerifier: "Hyperion ≈ 116 m ; la statue avec son socle ≈ 93 m" },
    { dessin: "abeille", court: "5 yeux", question: "Combien d'yeux a une abeille ?", choix: ["2", "4", "5", "8"], bonne: "5",
      info: "Deux gros yeux à facettes sur les côtés, et trois petits yeux simples sur le dessus de la tête.",
      cle: ["2 + 3", "5"], phrase: "[Deux gros et trois petits] : les petits, sur le front, guettent la lumière." },
    { dessin: "autruche", court: "Autruche", question: "Quel est le plus grand oiseau du monde ?", choix: ["Le condor", "L'autruche", "L'émeu", "L'albatros"], bonne: "L'autruche",
      info: "Elle peut dépasser 2,5 m et 100 kg, et court à 70 km/h sans pouvoir voler.",
      cle: ["œil", "> cerveau"], phrase: "Son [œil est plus gros que son cerveau] : environ 5 cm de large.", aVerifier: "œil ≈ 5 cm, plus gros que son cerveau" },
    { dessin: "lumiere", court: "300 000 km/s", question: "Quelle distance la lumière parcourt-elle en une seconde ?", choix: ["3 000 km", "30 000 km", "300 000 km", "3 millions de km"], bonne: "300 000 km",
      info: "C'est la limite de vitesse de l'Univers : rien ne va plus vite qu'elle.",
      cle: ["300 000", "km/s"], phrase: "En une seconde, elle ferait [sept fois et demie le tour de la Terre]." },
    { dessin: "fer", court: "Fe", question: "Quel est le symbole chimique du fer ?", choix: ["Fr", "Fe", "F", "Ir"], bonne: "Fe",
      info: "Il vient du latin ferrum. Le noyau de la Terre est fait surtout de fer.",
      cle: ["FE", "FErrum"], phrase: "Le latin [FErrum] a donné fer, ferraille et ferroviaire." },
    { dessin: "sel", court: "Na", question: "Quel est le symbole chimique du sodium ?", choix: ["So", "Sd", "Na", "S"], bonne: "Na",
      info: "Il vient de son nom latin, natrium. Uni au chlore, il fait le sel de table.",
      cle: ["NA", "NAtrium"], phrase: "Na comme [NAtrium] : le sel de cuisine, c'est NaCl." },
    { dessin: "diamant", court: "Carbone", question: "De quoi est fait un diamant ?", choix: ["De quartz", "De carbone", "De verre", "De sel"], bonne: "De carbone",
      info: "Ses atomes de carbone sont serrés en un réseau très rigide : c'est le minéral naturel le plus dur.",
      cle: ["diamant", "= crayon"], phrase: "Diamant et mine de crayon : [le même carbone], rangé autrement." },
    { dessin: "hydrogene", court: "Hydrogène", question: "De quel gaz le Soleil est-il surtout fait ?", choix: ["D'oxygène", "D'hydrogène", "De méthane", "D'azote"], bonne: "D'hydrogène",
      info: "En son cœur, l'hydrogène fusionne en hélium : c'est ce qui le fait briller.",
      cle: ["H", "carburant"], phrase: "L'hydrogène, [le premier élément du tableau], est le carburant des étoiles.", aVerifier: "≈ 73 % d'hydrogène et 25 % d'hélium, en masse" },
    { dessin: "lait", court: "20 dents", question: "Combien de dents de lait a un enfant ?", choix: ["16", "20", "24", "32"], bonne: "20",
      info: "Elles tombent à partir de 6 ans environ, et l'adulte finira avec 32 dents.",
      cle: ["20 + 12", "32"], phrase: "Les douze en plus, [les grosses molaires du fond], poussent sans dent de lait avant elles." },
    { dessin: "sang", court: "5 litres", question: "Combien de litres de sang a un adulte, environ ?", choix: ["1 litre", "5 litres", "10 litres", "20 litres"], bonne: "5 litres",
      info: "Au repos, le cœur fait passer tout ce sang dans le corps en une minute environ.",
      cle: ["5 L", "1 minute"], phrase: "Le cœur pompe [environ 5 litres par minute] : tout le sang, chaque minute." },
    { dessin: "crabe", court: "10 pattes", question: "Combien de pattes a un crabe ?", choix: ["6", "8", "10", "12"], bonne: "10",
      info: "Huit pattes pour marcher de côté, et deux pinces, qui sont aussi des pattes.",
      cle: ["DÉCA", "10"], phrase: "Le crabe est un [DÉCApode] : DÉCA veut dire dix, comme dans décade." },
    { dessin: "dromadaire", court: "1 bosse", question: "Combien de bosses a un dromadaire ?", choix: ["Une", "Deux", "Trois", "Aucune"], bonne: "Une",
      info: "Le chameau de Bactriane, lui, en a deux. Et ces bosses stockent de la graisse, pas de l'eau.",
      cle: ["D", "1 bosse"], phrase: "Couche les lettres : [le D a une bosse, le B en a deux], pour Dromadaire et Bactriane." },
    { dessin: "etoiledemer", court: "5 bras", question: "Combien de bras a une étoile de mer, le plus souvent ?", choix: ["4", "5", "6", "8"], bonne: "5",
      info: "Si elle en perd un, il repousse, et chez certaines espèces un bras seul refait une étoile entière.",
      cle: ["5", "une main"], phrase: "Comme [les cinq doigts d'une main] : la plupart en ont cinq, certaines bien plus." },
    { dessin: "elephant", court: "22 mois", question: "Combien de temps dure la grossesse d'une éléphante ?", choix: ["9 mois", "12 mois", "22 mois", "36 mois"], bonne: "22 mois",
      info: "C'est la plus longue des mammifères terrestres, et l'éléphanteau pèse déjà une centaine de kilos.",
      cle: ["22 mois", "≈ 2 ans"], phrase: "Une éléphante attend [presque deux ans] : le temps de deux grossesses humaines et demie." },
    { dessin: "flamant", court: "Flamant rose", question: "Qu'est-ce qui rend les flamants roses ?", choix: ["Leur sang", "Leur nourriture", "Le soleil", "Leurs gènes"], bonne: "Leur nourriture",
      info: "Les petites crevettes et les algues qu'ils mangent contiennent des pigments roses. À la naissance, un flamant est gris.",
      cle: ["rose", "crevettes"], phrase: "Ils sont [ce qu'ils mangent] : sans crevettes, ils pâlissent." },
    { dessin: "colibri", court: "Colibri", question: "Combien de fois par seconde un colibri bat-il des ailes, environ ?", choix: ["2", "10", "50", "500"], bonne: "50",
      info: "Certains dépassent 80 battements par seconde, assez pour faire du surplace et même reculer.",
      cle: ["50", "par seconde"], phrase: "Ses ailes vont si vite [qu'on les entend bourdonner] : en anglais, c'est le hummingbird.", aVerifier: "≈ 50 battements par seconde selon les espèces" },
    { dessin: "tortue", court: "Tortue", question: "Lequel de ces animaux vit le plus longtemps ?", choix: ["L'éléphant", "Le perroquet", "La tortue géante", "Le cheval"], bonne: "La tortue géante",
      info: "Une tortue géante peut dépasser 150 ans. Le perroquet, souvent cité, atteint plutôt 80 ans.",
      cle: ["150 ans"], phrase: "[Lente à tout, même à vieillir] : la tortue géante passe les 150 ans.", aVerifier: "tortue géante > 150 ans ; grands perroquets ≈ 80 ans" },
    { dessin: "etrier", court: "Étrier", question: "Quel est le plus petit os du corps humain ?", choix: ["L'étrier", "La phalange de l'orteil", "Le coccyx", "La rotule"], bonne: "L'étrier",
      info: "Il se trouve dans l'oreille, mesure environ 3 mm, et transmet les sons à l'oreille interne.",
      cle: ["étrier", "3 mm"], phrase: "Il a [la forme d'un étrier de cavalier], d'où son nom." },
    { dessin: "pouls", court: "70 / min", question: "Au repos, combien de fois par minute bat le cœur d'un adulte, environ ?", choix: ["20", "70", "150", "300"], bonne: "70",
      info: "Chez une personne au repos, on compte en général entre 60 et 100 battements par minute.",
      cle: ["≈ 1", "par seconde"], phrase: "Un peu plus vite que [la trotteuse d'une horloge] : à peu près un battement par seconde." },
    { dessin: "cheveux", court: "1 cm / mois", question: "De combien poussent les cheveux en un mois, environ ?", choix: ["1 mm", "1 cm", "5 cm", "10 cm"], bonne: "1 cm",
      info: "Ça fait une douzaine de centimètres par an : la longueur d'une règle d'écolier en deux ans et demi.",
      cle: ["1 cm", "par mois"], phrase: "[Un centimètre par mois] : à peu près la largeur d'un ongle." },
    { dessin: "eaucorps", court: "60 % d'eau", question: "Quelle part du corps d'un adulte est faite d'eau, environ ?", choix: ["10 %", "30 %", "60 %", "90 %"], bonne: "60 %",
      info: "Un bébé en contient encore plus, près de 75 %.",
      cle: ["60 %", "3 sur 5"], phrase: "Plus de la moitié de ton poids est de l'eau : [trois cinquièmes], environ." },
    { dessin: "argent", court: "L'argent", question: "Quel métal conduit le mieux l'électricité ?", choix: ["Le cuivre", "L'or", "L'argent", "L'aluminium"], bonne: "L'argent",
      info: "Le cuivre arrive juste derrière, et c'est lui qu'on met dans les fils : il coûte bien moins cher.",
      cle: ["Ag", "n° 1"], phrase: "L'argent gagne d'un cheveu, mais [le cuivre gagne au prix] : d'où les fils orange.", aVerifier: "conductivité : argent ≈ 105 % du cuivre" },
    { dessin: "anneelumiere", court: "Année-lumière", question: "Qu'est-ce qu'une année-lumière ?", choix: ["Une durée", "Une distance", "Une vitesse", "Une luminosité"], bonne: "Une distance",
      info: "C'est le chemin que parcourt la lumière en un an : environ 9 500 milliards de kilomètres.",
      cle: ["distance"], phrase: "Le piège est dans le nom : [une année-lumière se mesure en kilomètres]." },
  ];
  return { DESSINS: D, VIES: V, VIES_TEXTE: VT, QUESTIONS };
}

export const LOT_02 = lot();
