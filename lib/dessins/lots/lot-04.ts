/**
 * Lot 04 des dessins des questions — l'espace,.
 *
 * Porté de la maquette « Le truc qui reste » (Tony et Claude, 27 octobre
 * 2026) : chaque dessin, son animation une fois posé (`VIES`), et la
 * question qu'il illustre. Les questions ne sont pas encore dans la base de
 * Hyphe : voir lib/dessins/catalogue.ts.
 */

import type { Couleur } from "@/lib/dessins/planche";
import {
  anneau,
  dist,
  forme,
  lueur,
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

  /* Vénus : son tour sur elle-même dure plus que son année */
  D.venus = (P) => {
    P.etape("souffle");
    sphere(P, 40, 120, 22, "jaune", "orange");
    const rangee = (n: number, y: number, c: Couleur) => { for (let k = 0; k < n; k++) P.point(80 + (k % 81) * 3.2, y + Math.floor(k / 81) * 5, 1, c, (0.5 * k) / n); };
    P.etape("tic");
    rangee(225, 140, "gris");
    P.texte(80, 172, "un tour du Soleil : 225 j", { aligne: "left", c: "gris", police: "sans", gras: true, taille: 13 });
    P.etape("carillon");
    rangee(243, 74, "orange");
    P.texte(80, 60, "un tour sur elle-même : 243 j", { aligne: "left", c: "orange", police: "sans", gras: true, taille: 13 });
  };
  V.venus = vies.selon([(p) => p.x < 70, vies.tourne(40, 120, { v: -0.05 })], [(p) => p.c === "orange", vies.vague({ v: 50, ampl: 0.8, large: 60 })]);

  /* La Station spatiale : seize levers de soleil par jour */
  const SOLEILS = Array.from({ length: 16 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 8; return [180 + 100 * Math.cos(a), 120 + 100 * Math.sin(a)]; });
  D.iss = (P) => {
    P.etape("souffle");
    sphere(P, 180, 120, 54, "bleu", "indigo");
    P.cercle(180, 120, 74, { pas: 3.4, r: 0.6, c: "pale" });
    SOLEILS.forEach(([x, y], k) => { P.etape(k === 15 ? "carillon" : "tic"); P.disque(x, y, 6, { d: 1.2, r: 0.7, c: (px, py) => (dist(px, py, x, y) > 4 ? "orange" : "jaune") }); });
    P.point(180, 46, 3, "rose");
    P.texte(180, 120, "16", { police: "titre", taille: 34, c: "pale" });
  };
  V.iss = vies.selon([(p) => p.c === "rose", (p, i, t) => [...tourne(p, 180, 120, t * 0.7), 1, 1]], [(p) => p.c === "orange" || p.c === "jaune", vies.tour(SOLEILS, { v: 3.5, ampl: 1.7 })]);

  /* Uranus : elle roule couchée */
  D.uranus = (P) => {
    P.etape("souffle");
    sphere(P, 180, 120, 62, "bleu", "indigo");
    P.etape("goutte");
    P.semer((x, y) => { const q = ((x - 180) / 18) ** 2 + ((y - 120) / 92) ** 2; return q < 1 && q > 0.72 && !(dist(x, y, 180, 120) < 62 && x < 180); }, [160, 26, 200, 214], { d: 1.2, r: 0.6, c: "gris" });
    P.etape("carillon");
    P.ligne(90, 112, 270, 128, { pas: 3, r: 0.9, c: "rose" });
    P.texte(300, 140, "98°", { police: "titre", taille: 30, c: "rose" });
  };
  V.uranus = vies.tourne(180, 120, { filtre: (p) => p.x < 280, v: 0.18 });

  /* La Voie lactée : le lait */
  D.voielactee = (P) => {
    P.etape("souffle");
    P.disque(180, 120, 22, { d: 1.3, r: (x, y) => 1 - (0.5 * dist(x, y, 180, 120)) / 22, c: () => (P.rng() < 0.3 ? "jaune" : "pale"), t: (x, y) => (0.2 * dist(x, y, 180, 120)) / 22 });
    [0, Math.PI].forEach((phase) => {
      P.etape("souffle");
      for (let j = 0; j < 520; j++) {
        const u = j / 520, a = phase + u * 3.4 * Math.PI / 1.4, r = 22 + u * 110, e = (P.rng() - 0.5) * (8 + 18 * u);
        P.point(180 + (r + e) * Math.cos(a), 120 + 0.62 * (r + e) * Math.sin(a), 0.5 + 0.5 * P.rng(), P.rng() < 0.15 ? "indigo" : "violet", 0.5 * u);
      }
    });
    P.etape("carillon");
    P.bille(250, 154, 3.4, "jaune", 0);
    P.texte(262, 176, "le Soleil", { aligne: "left", c: "encre", police: "sans", gras: true, taille: 13 });
  };
  V.voielactee = (p, i, t) => { if (p.c === "jaune" && p.x > 240) return [0, 0, 1 + 0.4 * Math.sin(t * 3), 1]; const dx = p.x - 180, dy = (p.y - 120) / 0.62, a = t * 0.06, nx = dx * Math.cos(a) - dy * Math.sin(a), ny = dx * Math.sin(a) + dy * Math.cos(a); return [nx - dx, ny * 0.62 - dy * 0.62, 1, 1]; };

  /* La gamme : les syllabes d'un hymne latin */
  const NOTES = ["ut", "ré", "mi", "fa", "sol", "la", "si"];
  D.gamme = (P) => {
    for (let k = 0; k < 5; k++) P.ligne(30, 70 + k * 16, 340, 70 + k * 16, { pas: 3.2, r: 0.55, c: "gris" });
    NOTES.forEach((n, k) => {
      const x = 60 + k * 42, y = 150 - k * 8;
      P.etape(k === 6 ? "carillon" : "goutte");
      P.semer((px, py) => ((px - x) / 8) ** 2 + ((py - y) / 6) ** 2 < 1, [x - 8, y - 6, x + 8, y + 6], { d: 1, r: 0.7, c: k === 0 ? "rose" : "encre" });
      P.ligne(x + 7, y, x + 7, y - 40, { pas: 2, r: 0.7, c: "encre" });
      P.texte(x, 196, n, { c: k === 0 ? "rose" : "encre", police: "sans", gras: true, taille: 15 });
    });
  };
  V.gamme = (p, i, t) => { if (p.y > 180 || p.y < 60 && false) return [0, 0, 1, 1]; if (p.c === "gris") return [0, 0, 1, 1]; const k = Math.round((p.x - 60) / 42); return [0, k === Math.floor(t * 2.5) % 7 ? -4 : 0, 1, 1]; };

  /* Le violon : quatre cordes */
  const CAISSE = (x: number, y: number) => { const u = (y - 120) / 92; if (Math.abs(u) > 1) return false; const larg = 46 + 14 * Math.cos(u * Math.PI * 1.5) ** 2 - 16 * Math.exp(-((u * 4) ** 2)); return Math.abs(x - 180) < larg * Math.sqrt(1 - u * u * 0.9); };
  D.violon = (P) => {
    P.etape("souffle");
    forme(P, CAISSE, [110, 26, 250, 214], "orange", { d: 1.6, fond: 0.3, c: () => (P.rng() < 0.2 ? "rouge" : "orange") });
    [[156, 1], [204, -1]].forEach(([x, s]) => P.trace([[x, 104], [x + s * 4, 112], [x, 120], [x - s * 4, 128], [x, 136]], { pas: 1.6, r: 0.7, c: "encre" }));
    for (let k = 0; k < 4; k++) {
      P.etape(k === 3 ? "carillon" : "goutte");
      P.ligne(171 + k * 6, 14, 168 + k * 8, 196, { pas: 2.4, r: 0.6, c: "encre", t0: 0, t1: 0.2 });
    }
    P.texte(300, 120, "sol ré la mi", { c: "encre", police: "sans", gras: true, taille: 14 });
  };
  V.violon = (p, i, t) => (p.c === "encre" && p.y < 200 && Math.abs(p.x - 180) < 16 && (p.y < 100 || p.y > 140) ? [0.8 * Math.sin(t * 30 + Math.round((p.x - 168) / 7)) * Math.sin(((p.y - 14) / 182) * Math.PI), 0, 1, 1] : [0, 0, 1, 1]);

  /* La chapelle Sixtine : il peignait debout */
  D.sixtine = (P) => {
    P.trace(Array.from({ length: 31 }, (_, k) => { const a = Math.PI + (k * Math.PI) / 30; return [180 + 160 * Math.cos(a), 110 + 80 * Math.sin(a)]; }), { pas: 3, r: 0.8, c: "gris" });
    P.etape("souffle");
    P.semer((x, y) => { const q = ((x - 180) / 152) ** 2 + ((y - 110) / 72) ** 2; return q < 1 && q > 0.7 && y < 110; }, [28, 38, 332, 110], { d: 1.8, r: 0.7, c: () => (P.rng() < 0.4 ? "orange" : "jaune"), proba: () => 0.6 });
    P.etape("goutte");
    for (const y of [150, 210]) P.ligne(60, y, 300, y, { pas: 2.6, r: 0.9, c: "encre" });
    for (const x of [70, 290]) P.ligne(x, 150, x, 230, { pas: 2.6, r: 0.9, c: "encre" });
    P.etape("carillon");
    P.cercle(180, 104, 8, { pas: 1.6, r: 0.8, c: "rose" });
    P.trace([[180, 112], [178, 148]], { pas: 2, r: 1, c: "rose" });
    P.trace([[178, 148], [170, 150]], { pas: 2, r: 1, c: "rose" }); P.trace([[178, 148], [186, 150]], { pas: 2, r: 1, c: "rose" });
    P.trace([[179, 120], [196, 96], [200, 74]], { pas: 2, r: 1, c: "rose" });
    P.texte(180, 232, "debout, la tête en arrière", { c: "rose", police: "sans", gras: true, taille: 13 });
  };
  V.sixtine = vies.selon([(p) => p.c === "rose" && p.x > 182 && p.y < 122, vies.balance(179, 120, { ampl: 0.18, v: 2 })], [(p) => p.c === "jaune" || p.c === "orange", vies.lueur(180, 110, { v: 0.15, ampl: 0.5 })]);

  /* L'alphabet grec : 24 lettres */
  const GREC = "αβγδεζηθικλμνξοπρστυφχψω";
  const PLACE = (k: number): [number, number] => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 24; return [180 + 92 * Math.cos(a), 120 + 92 * Math.sin(a)]; };
  D.grec = (P) => {
    P.cercle(180, 120, 76, { pas: 3.4, r: 0.6, c: "pale" });
    [...GREC].forEach((l, k) => {
      P.etape(k === 23 ? "carillon" : "tic");
      const [x, y] = PLACE(k);
      P.point(180 + 76 * ((x - 180) / 92), 120 + 76 * ((y - 120) / 92), 1.6, k === 0 || k === 23 ? "rose" : "gris");
      P.texte(x, y, l, { c: k === 0 || k === 23 ? "rose" : "encre", police: "sans", gras: true, taille: 17 });
    });
    P.texte(180, 122, "24", { police: "titre", taille: 40, c: "encre" });
  };
  V.grec = vies.lueur(180, 120, { v: 0.3, ampl: 1.5 });
  VT.grec = (tx, t) => { if (tx.s === "24") return [0, 0, 1, 1, 0]; const a = 0.05 * Math.sin(t * 0.8), dx = tx.x - 180, dy = tx.y - 120; return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1, 0]; };

  /* Les cartes : 52, comme les semaines */
  const CARTES: number[][] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) CARTES.push([34 + c * 24, 44 + r * 40, r]);
  D.cartes = (P) => {
    CARTES.forEach(([x, y, r], k) => {
      P.etape(k === 51 ? "carillon" : "tic");
      P.trace(rect(x - 9, y - 14, x + 9, y + 14), { ferme: true, pas: 2.2, r: 0.55, c: "gris" });
      P.disque(x, y, 4, { d: 1, r: 0.6, c: r % 2 ? "rouge" : "encre" });
    });
    P.texte(180, 220, "4 × 13 = 52", { c: "encre", police: "sans", gras: true, taille: 16 });
  };
  V.cartes = vies.tour(CARTES.map(([x, y]) => [x, y]), { filtre: (p) => p.y < 200, v: 8, ampl: 1.5 });

  /* Le marathon : 42 km, et 195 m pour la loge royale */
  D.marathon = (P) => {
    const route = (x: number) => 130 + 30 * Math.sin(x * 0.03);
    for (let x = 20; x < 320; x += 3) P.point(x, route(x), 0.6, "pale");
    for (let k = 0; k < 42; k++) { P.etape("tic"); const x = 20 + k * 6.9; P.point(x, route(x), 1.8, "encre"); }
    P.texte(160, 70, "42 km", { police: "titre", taille: 30, c: "encre" });
    P.etape("carillon");
    for (let x = 310; x < 326; x += 1.6) P.point(x, route(x), 1.5, "rose");
    P.ligne(326, route(326) - 30, 326, route(326) + 4, { pas: 2, r: 0.8, c: "rose" });
    P.semer(() => true, [326, route(326) - 30, 342, route(326) - 18], { d: 1.4, r: 0.6, c: "rose", proba: (x, y) => ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 1 : 0.1) });
    P.texte(326, route(326) + 26, "+ 195 m", { c: "rose", police: "sans", gras: true, taille: 15 });
  };
  V.marathon = vies.vague({ filtre: (p) => p.c === "encre" || p.c === "pale", v: 70, ampl: 1.2, large: 50 });

  /* Les anneaux olympiques : cinq */
  const ANNEAUX: ReadonlyArray<readonly [number, number, Couleur]> = [[96, 98, "bleu"], [180, 98, "encre"], [264, 98, "rouge"], [138, 138, "jaune"], [222, 138, "vert"]];
  D.olympiques = (P) => {
    ANNEAUX.forEach(([x, y, c], k) => { P.etape(k === 4 ? "carillon" : "goutte"); anneau(P, x, y, 38, 38, 6, c, { d: 1.1 }); });
    P.texte(180, 214, "5 continents", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.olympiques = (p, i, t) => { const k = proche(p.x, p.y, ANNEAUX.map(([x, y]) => [x, y])); const [x, y] = ANNEAUX[k]; return p.y > 200 ? [0, 0, 1, 1] : [0, 0, lueur(p, x, y, t + k * 0.4, 0.35, 0.8), 1]; };

  /* Le Tour de France : 21 étapes */
  const HEX = poly(6, 180, 120, 96, Math.PI / 2);
  const ETAPES = Array.from({ length: 21 }, (_, k) => { const a = -Math.PI / 2 + 0.3 + (k * (2 * Math.PI - 0.6)) / 20; const r = 70 + 8 * Math.sin(k * 1.7); return [180 + r * Math.cos(a), 120 + r * 0.95 * Math.sin(a)]; });
  D.tourdefrance = (P) => {
    P.trace(HEX, { ferme: true, pas: 3.4, r: 0.7, c: "pale" });
    ETAPES.forEach(([x, y], k) => {
      P.etape(k === 20 ? "carillon" : "tic");
      if (k) P.ligne(ETAPES[k - 1][0], ETAPES[k - 1][1], x, y, { pas: 3, r: 0.6, c: "jaune" });
      P.bille(x, y, k === 20 ? 6 : 3.2, k === 20 ? "jaune" : "encre", 0);
    });
    P.texte(180, 120, "21", { police: "titre", taille: 40, c: "jaune" });
  };
  V.tourdefrance = vies.tour(ETAPES, { filtre: (p) => p.c === "encre" || p.c === "jaune", v: 5, ampl: 1.8 });

  /* Le cube : douze arêtes */
  const S = [[110, 90], [210, 90], [210, 190], [110, 190], [160, 50], [260, 50], [260, 150], [160, 150]];
  const ARETES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  D.cube = (P) => {
    ARETES.forEach(([a, b], k) => {
      P.etape(k === 11 ? "carillon" : "goutte");
      P.ligne(S[a][0], S[a][1], S[b][0], S[b][1], { pas: 2.4, r: k < 4 ? 1.2 : 0.9, c: k < 4 ? "encre" : k < 8 ? "gris" : "rose", t0: 0, t1: 0.2 });
    });
    P.texte(300, 210, "4 + 4 + 4", { c: "rose", police: "sans", gras: true, taille: 16 });
  };
  V.cube = vies.tour(ARETES.map(([a, b]) => [(S[a][0] + S[b][0]) / 2, (S[a][1] + S[b][1]) / 2]), { filtre: (p) => p.y < 200, v: 3, ampl: 1.6 });

  /* Gauss : 1 + 2 + … + 100 = 5 050 */
  D.gauss = (P) => {
    const e = 14, x0 = 60, y0 = 190;
    P.trace(rect(x0 - 8, y0 - 10 * e - 8, x0 + 9 * e + 8, y0 + 8), { ferme: true, pas: 3, r: 0.6, c: "pale" });
    for (let c = 0; c < 10; c++) {
      P.etape("tic");
      for (let r = 0; r <= c; r++) P.point(x0 + c * e, y0 - r * e, 4.4, "rose", r * 0.01);
    }
    for (let c = 0; c < 10; c++) {
      P.etape(c === 9 ? "carillon" : "goutte");
      for (let r = c + 1; r <= 10; r++) P.point(x0 + c * e, y0 - r * e, 4.4, "bleu", (r - c) * 0.01);
    }
    P.texte(270, 112, "50 × 101", { c: "encre", police: "sans", gras: true, taille: 17 });
    P.texte(270, 146, "= 5 050", { c: "rose", police: "sans", gras: true, taille: 17 });
  };
  V.gauss = (p, i, t) => (p.c === "bleu" ? [0, -3 * (0.5 + 0.5 * Math.sin(t * 1.3)), 1, 1] : [0, 0, 1, 1]);

  /* Le tour complet : 360 degrés */
  D.degres = (P) => {
    P.disque(180, 120, 4, { d: 1, r: 0.8, c: "encre" });
    for (let k = 0; k < 36; k++) {
      P.etape(k === 35 ? "carillon" : "tic");
      for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + ((k * 10 + j) * Math.PI) / 180, l = j === 0 ? (k % 9 === 0 ? 16 : 9) : 4; P.point(180 + 96 * Math.cos(a), 120 + 96 * Math.sin(a), j ? 0.6 : 1, j ? "gris" : "encre", j * 0.004); if (l > 4) P.ligne(180 + (96 - l) * Math.cos(a), 120 + (96 - l) * Math.sin(a), 180 + 96 * Math.cos(a), 120 + 96 * Math.sin(a), { pas: 2.4, r: 0.6, c: "encre" }); }
    }
    P.texte(180, 122, "360°", { police: "titre", taille: 38, c: "rose" });
  };
  V.degres = vies.lueur(180, 120, { v: 0.25, ampl: 1.2 });

  /* Les nombres premiers : 2 est le seul pair */
  const PREMIERS = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]);
  const CASE = (n: number): [number, number] => [76 + ((n - 1) % 10) * 21, 22 + Math.floor((n - 1) / 10) * 20];
  D.premiers = (P) => {
    for (let n = 1; n <= 100; n++) { const [x, y] = CASE(n); P.point(x, y, n % 2 ? 1.2 : 1.6, n % 2 ? "pale" : "gris"); }
    [...PREMIERS].filter((n) => n !== 2).forEach((n) => { P.etape("tic"); const [x, y] = CASE(n); P.bille(x, y, 5, "bleu", 0); });
    P.etape("carillon");
    P.bille(...CASE(2), 7.5, "rose", 0);
    P.texte(30, 22, "2", { police: "titre", taille: 30, c: "rose" });
  };
  V.premiers = (p, i, t) => (p.c === "rose" ? [0, 0, 1 + 0.2 * Math.sin(t * 3), 1] : p.c === "bleu" ? [0, 0, 1 + 0.25 * Math.max(0, Math.sin(t * 2 - p.x * 0.03 - p.y * 0.02)) ** 4, 1] : [0, 0, 1, 1]);

  /* Le nombre d'or : 1,618 */
  D.or1618 = (P) => {
    const carres = [[40, 40, 144], [184, 40, 89], [218, 129, 55], [184, 150, 34], [184, 129, 21]];
    carres.forEach(([x, y, s]) => { P.etape("goutte"); P.trace(rect(x, y, x + s, y + s), { ferme: true, pas: 2.6, r: 0.7, c: "gris", t0: 0, t1: 0.2 }); });
    P.etape("carillon");
    const pts = [];
    for (let k = 0; k < 260; k++) { const a = (k / 260) * 4 * Math.PI, r = 150 * Math.exp(-0.3063 * a); pts.push([200 + r * Math.cos(a + Math.PI), 120 + r * Math.sin(a + Math.PI) * 0.8]); }
    pts.forEach(([x, y], k) => P.point(x, y, 1.3 - k * 0.003, "rose", (0.5 * k) / 260));
    P.texte(300, 226, "1,618", { police: "titre", taille: 28, c: "rose" });
  };
  V.or1618 = vies.selon([(p) => p.c === "rose" && p.y < 210, vies.vague({ v: 120, ampl: 1, large: 80 })]);

  /* La grosse : douze douzaines */
  const BOITES = Array.from({ length: 12 }, (_, k) => [52 + (k % 4) * 78, 44 + Math.floor(k / 4) * 62]);
  D.grosse = (P) => {
    BOITES.forEach(([x, y], k) => {
      P.etape(k === 11 ? "carillon" : "goutte");
      P.trace(rect(x - 30, y - 24, x + 30, y + 24), { ferme: true, pas: 2.6, r: 0.6, c: "gris", t0: 0, t1: 0.1 });
      for (let j = 0; j < 12; j++) P.point(x - 18 + (j % 4) * 12, y - 12 + Math.floor(j / 4) * 12, 3.4, "orange", j * 0.008);
    });
    P.texte(180, 228, "12 × 12 = 144", { c: "encre", police: "sans", gras: true, taille: 16 });
  };
  V.grosse = vies.tour(BOITES, { filtre: (p) => p.y < 210, v: 2.5, ampl: 1.4 });

  /* Les mois de 28 jours : tous */
  const JOURS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MOIS = Array.from({ length: 12 }, (_, k) => [50 + (k % 4) * 86, 46 + Math.floor(k / 4) * 66]);
  D.mois28 = (P) => {
    MOIS.forEach(([x, y], k) => {
      P.etape(k === 11 ? "carillon" : "goutte");
      for (let j = 0; j < JOURS[k]; j++) P.point(x - 30 + (j % 7) * 10, y - 22 + Math.floor(j / 7) * 10, j < 28 ? 2.2 : 1.6, j < 28 ? "rose" : "pale", j * 0.004);
    });
    P.texte(180, 228, "28 jours au moins, partout", { c: "rose", police: "sans", gras: true, taille: 14 });
  };
  V.mois28 = vies.tour(MOIS, { filtre: (p) => p.c === "rose", v: 2, ampl: 1.5 });

  /* L'octet : huit bits */
  const BITS = "10110010";
  D.octet = (P) => {
    [...BITS].forEach((b, k) => {
      P.etape(k === 7 ? "carillon" : "tic");
      const x = 50 + k * 37;
      P.trace(rect(x - 15, 76, x + 15, 124), { ferme: true, pas: 2.4, r: 0.7, c: "encre", t0: 0, t1: 0.1 });
      if (b === "1") P.semer(() => true, [x - 13, 78, x + 13, 122], { d: 2, r: 0.6, c: "bleu", proba: () => 0.4 });
      P.texte(x, 100, b, { police: "titre", taille: 28, c: b === "1" ? "encre" : "gris" });
    });
    P.texte(180, 168, "8 bits = 256 valeurs", { c: "encre", police: "sans", gras: true, taille: 16 });
  };
  V.octet = vies.tour(Array.from({ length: 8 }, (_, k) => [50 + k * 37, 100]), { filtre: (p) => p.y < 130, v: 4, ampl: 1.4 });

  /* « www » : la toile */
  D.www = (P) => {
    const n = 10, rayons = Array.from({ length: n }, (_, k) => (k * 2 * Math.PI) / n + 0.2);
    P.etape("souffle");
    rayons.forEach((a) => P.ligne(180, 120, 180 + 120 * Math.cos(a), 120 + 100 * Math.sin(a), { pas: 3, r: 0.6, c: "gris" }));
    for (let r = 1; r <= 5; r++) {
      P.etape("tic");
      rayons.forEach((a, k) => { const b = rayons[(k + 1) % n]; P.ligne(180 + r * 22 * Math.cos(a), 120 + r * 18 * Math.sin(a), 180 + r * 22 * Math.cos(b), 120 + r * 18 * Math.sin(b), { pas: 2.6, r: 0.55, c: "gris" }); });
    }
    P.etape("carillon");
    [[0, 3], [2, 5], [4, 2], [6, 4], [8, 3], [5, 1]].forEach(([k, r]) => P.bille(180 + r * 22 * Math.cos(rayons[k]), 120 + r * 18 * Math.sin(rayons[k]), 5, "rose", 0));
    P.texte(180, 228, "W W W", { police: "titre", taille: 26, c: "encre" });
  };
  V.www = vies.flotte({ filtre: (p) => p.y < 210, ampl: 2.4, v: 1, onde: 0.02 });

  /* Le Web : né au CERN, en 1989 */
  const NOEUDS = [[180, 112], [120, 70], [250, 64], [90, 160], [270, 170], [180, 200], [40, 100], [330, 110]];
  D.web1989 = (P) => {
    P.cercle(180, 112, 70, { pas: 3, r: 0.6, c: "pale" });
    P.etape("souffle");
    P.bille(180, 112, 10, "bleu", 0);
    P.texte(180, 140, "CERN", { c: "bleu", police: "sans", gras: true, taille: 14 });
    NOEUDS.slice(1).forEach(([x, y], k) => {
      P.etape(k === 6 ? "carillon" : "goutte");
      const [px, py] = NOEUDS[k < 4 ? 0 : k - 3];
      P.ligne(px, py, x, y, { pas: 3, r: 0.6, c: "gris", t0: 0, t1: 0.15 });
      P.bille(x, y, 5, "rose", 0.15);
    });
    P.texte(180, 30, "1989", { police: "titre", taille: 34, c: "encre" });
  };
  V.web1989 = (p, i, t) => (p.c === "rose" ? [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 2.4 - dist(p.x, p.y, 180, 112) * 0.03)) ** 3, 1] : p.c === "gris" ? [0, 0, 1, 0.5 + 0.5 * Math.sin(t * 3 - dist(p.x, p.y, 180, 112) * 0.06)] : [0, 0, 1, 1]);

  /* Les voyelles : six, avec le Y */
  const ALPHA = "abcdefghijklmnopqrstuvwxyz", VOY = "aeiouy";
  const POS = (k: number): [number, number] => [30 + (k % 13) * 25, 90 + Math.floor(k / 13) * 70];
  D.voyelles = (P) => {
    [...ALPHA].forEach((l, k) => { if (!VOY.includes(l)) P.bille(...POS(k), 4, "pale", 0); });
    [...VOY].forEach((l, j) => {
      const k = ALPHA.indexOf(l), [x, y] = POS(k);
      P.etape(j === 5 ? "carillon" : "goutte");
      P.bille(x, y, 7, j === 5 ? "rose" : "encre", 0);
      P.texte(x, y - 24, l.toUpperCase(), { police: "titre", taille: 24, c: j === 5 ? "rose" : "encre" });
    });
  };
  V.voyelles = vies.tour([...VOY].map((l) => POS(ALPHA.indexOf(l))), { filtre: (p) => p.c !== "pale", v: 2, ampl: 1.5 });

  /* L'horloge : IIII plutôt que IV */
  D.iiii = (P) => {
    P.etape("souffle");
    P.cercle(180, 118, 96, { pas: 2.4, r: 1, c: "encre", t0: 0, t1: 0.3 });
    for (let k = 0; k < 12; k++) { P.etape("tic"); const a = -Math.PI / 2 + (k * Math.PI) / 6; P.ligne(180 + 82 * Math.cos(a), 118 + 82 * Math.sin(a), 180 + 90 * Math.cos(a), 118 + 90 * Math.sin(a), { pas: 2, r: 0.9, c: "gris" }); }
    P.ligne(180, 118, 180, 60, { pas: 2.4, r: 1, c: "rose" });
    P.ligne(180, 118, 214, 118, { pas: 2.4, r: 1.3, c: "encre" });
    P.etape("goutte");
    P.texte(180 + 64 * Math.cos(-Math.PI / 2 + (8 * Math.PI) / 6), 118 + 64 * Math.sin(-Math.PI / 2 + (8 * Math.PI) / 6), "VIII", { c: "gris", police: "sans", gras: true, taille: 16 });
    P.etape("carillon");
    P.texte(180 + 64 * Math.cos(-Math.PI / 2 + (4 * Math.PI) / 6), 118 + 64 * Math.sin(-Math.PI / 2 + (4 * Math.PI) / 6), "IIII", { c: "rose", police: "sans", gras: true, taille: 18 });
  };
  V.iiii = (p, i, t) => { const d = dist(p.x, p.y, 180, 118); if (d > 70 || d < 3) return [0, 0, 1, 1]; if (p.c === "rose") return [...tourne(p, 180, 118, t * 0.5), 1, 1]; if (p.c === "encre") return [...tourne(p, 180, 118, t * 0.04), 1, 1]; return [0, 0, 1, 1]; };

  /* L'alexandrin : deux fois six */
  D.alexandrin = (P) => {
    for (let k = 0; k < 12; k++) {
      P.etape("goutte");
      const x = 40 + k * 24 + (k >= 6 ? 20 : 0);
      P.bille(x, 120, 7, k < 6 ? "rose" : "bleu", 0);
    }
    P.texte(110, 156, "6", { police: "titre", taille: 28, c: "rose" });
    P.texte(274, 156, "6", { police: "titre", taille: 28, c: "bleu" });
    P.etape("carillon");
    P.ligne(190, 90, 190, 150, { pas: 2.4, r: 1, c: "encre" });
    P.texte(190, 72, "césure", { c: "encre", police: "sans", gras: true, taille: 15 });
  };
  V.alexandrin = (p, i, t) => { if (p.c !== "rose" && p.c !== "bleu") return [0, 0, 1, 1]; const k = Math.round((p.x - 40 - (p.x > 190 ? 20 : 0)) / 24); return [0, k === Math.floor(t * 4) % 12 ? -5 : 0, 1, 1]; };

  const QUESTIONS: QuestionDessinee[] = [
    { dessin: "venus", court: "Vénus", question: "Sur Vénus, qu'est-ce qui prend le plus de temps ?", choix: ["Un tour sur elle-même", "Un tour du Soleil", "Les deux pareil", "Ça dépend des saisons"], bonne: "Un tour sur elle-même",
      info: "Vénus met 243 jours terrestres à tourner sur elle-même, et 225 pour faire le tour du Soleil.",
      cle: ["243 > 225"], phrase: "Vénus tourne [à l'envers et au ralenti] : son tour sur elle-même dure plus que son année." },
    { dessin: "iss", court: "16 levers", question: "Combien de levers de soleil voit chaque jour l'équipage de la Station spatiale internationale ?", choix: ["1", "2", "16", "100"], bonne: "16",
      info: "La station fait le tour de la Terre en 90 minutes environ, à près de 28 000 km/h.",
      cle: ["16", "levers"], phrase: "[Un tour toutes les 90 minutes] : 24 heures divisées par une heure et demie, ça fait 16." },
    { dessin: "uranus", court: "Uranus", question: "Quelle planète tourne couchée sur le côté ?", choix: ["Jupiter", "Uranus", "Neptune", "Mars"], bonne: "Uranus",
      info: "Son axe est penché de 98°, peut-être après un choc géant il y a très longtemps.",
      cle: ["98°"], phrase: "Uranus [roule sur son orbite comme une bille], quand les autres tournent comme des toupies." },
    { dessin: "voielactee", court: "Voie lactée", question: "Comment s'appelle notre galaxie ?", choix: ["Andromède", "La Voie lactée", "Le Grand Nuage", "Orion"], bonne: "La Voie lactée",
      info: "Elle compte plus de 100 milliards d'étoiles, et le Soleil est loin du centre, dans un de ses bras.",
      cle: ["LACtée", "LAit"], phrase: "Lactée vient du latin lac, [le lait] : une traînée laiteuse en travers du ciel." },
    { dessin: "gamme", court: "Do ré mi", question: "D'où viennent les noms des notes do, ré, mi, fa, sol, la, si ?", choix: ["D'un hymne latin", "Des planètes", "Des jours de la semaine", "De l'alphabet grec"], bonne: "D'un hymne latin",
      info: "Au XIe siècle, Gui d'Arezzo prend la première syllabe de chaque vers d'un chant à saint Jean.",
      cle: ["UT RÉ MI"], phrase: "« [UT queant laxis, REsonare fibris, MIra gestorum]… » : le do s'appelait ut." },
    { dessin: "violon", court: "4 cordes", question: "Combien de cordes a un violon ?", choix: ["3", "4", "5", "6"], bonne: "4",
      info: "On les accorde sol, ré, la, mi, de la plus grave à la plus aiguë.",
      cle: ["4", "sol ré la mi"], phrase: "Ses cordes à vide donnent [sol, ré, la, mi], de cinq notes en cinq notes." },
    { dessin: "sixtine", court: "Debout", question: "Comment Michel-Ange a-t-il peint le plafond de la chapelle Sixtine ?", choix: ["Couché sur le dos", "Debout, la tête en arrière", "Sur une échelle", "Assis dans une nacelle"], bonne: "Debout, la tête en arrière",
      info: "Il y a travaillé quatre ans, de 1508 à 1512, sur un échafaudage qu'il avait conçu lui-même.",
      cle: ["debout"], phrase: "Le mythe le couche sur le dos, mais [il peignait debout, la tête renversée]." },
    { dessin: "grec", court: "24 lettres", question: "Combien de lettres compte l'alphabet grec ?", choix: ["22", "24", "26", "28"], bonne: "24",
      info: "Il va de l'alpha à l'oméga, et ses deux premières lettres ont donné le mot « alphabet ».",
      cle: ["ALPHA + BÊTA"], phrase: "[Alpha et bêta], ses deux premières lettres, ont donné le mot alphabet." },
    { dessin: "cartes", court: "52 cartes", question: "Combien de cartes compte un jeu classique, sans les jokers ?", choix: ["32", "52", "54", "78"], bonne: "52",
      info: "Quatre couleurs de treize cartes, de l'as au roi.",
      cle: ["4 × 13", "52"], phrase: "[52 cartes comme les 52 semaines], et 4 couleurs comme les 4 saisons." },
    { dessin: "marathon", court: "42,195 km", question: "Quelle distance fait un marathon ?", choix: ["40 km", "42,195 km", "45 km", "50 km"], bonne: "42,195 km",
      info: "La distance a été fixée en 1921, d'après le parcours des Jeux de Londres de 1908.",
      cle: ["42 km", "+ 195 m"], phrase: "À Londres, en 1908, on aurait [ajouté 195 m pour finir devant la loge royale].", aVerifier: "les 195 m de 1908 devant la loge royale (récit courant)" },
    { dessin: "olympiques", court: "5 anneaux", question: "Combien d'anneaux compte le drapeau olympique ?", choix: ["4", "5", "6", "7"], bonne: "5",
      info: "Coubertin les a dessinés en 1913 : avec le fond blanc, leurs couleurs se retrouvent dans tous les drapeaux de l'époque.",
      cle: ["5", "continents"], phrase: "[Cinq anneaux enlacés, pour les cinq continents] qui se retrouvent aux Jeux." },
    { dessin: "tourdefrance", court: "21 étapes", question: "Combien d'étapes compte, en général, le Tour de France ?", choix: ["7", "14", "21", "30"], bonne: "21",
      info: "Elles s'étalent sur trois semaines, avec deux jours de repos, pour environ 3 500 km.",
      cle: ["21", "3 semaines"], phrase: "[Trois semaines de sept jours] : 21 étapes, et deux jours de repos en plus." },
    { dessin: "cube", court: "12 arêtes", question: "Combien d'arêtes a un cube ?", choix: ["6", "8", "12", "24"], bonne: "12",
      info: "Il a aussi 6 faces et 8 sommets.",
      cle: ["4 + 4 + 4", "12"], phrase: "[Quatre en haut, quatre en bas, quatre debout] : douze arêtes." },
    { dessin: "gauss", court: "5 050", question: "Combien fait 1 + 2 + 3 + … + 100 ?", choix: ["1 000", "5 050", "5 100", "10 000"], bonne: "5 050",
      info: "Le jeune Gauss l'aurait trouvé en quelques secondes, à l'école, vers l'âge de dix ans.",
      cle: ["50 × 101", "5 050"], phrase: "[1 + 100, 2 + 99, 3 + 98…] : 50 paires qui font chacune 101.", aVerifier: "l'anecdote de Gauss enfant (récit courant)" },
    { dessin: "degres", court: "360°", question: "Combien de degrés compte un tour complet ?", choix: ["100", "180", "360", "400"], bonne: "360",
      info: "Les Babyloniens comptaient en soixante, et 360 se divise par 24 nombres différents.",
      cle: ["360", "≈ 365 jours"], phrase: "[Presque un degré par jour de l'année] : 360, facile à couper en 2, 3, 4, 5, 6…" },
    { dessin: "premiers", court: "Premier pair", question: "Quel est le seul nombre premier pair ?", choix: ["0", "1", "2", "4"], bonne: "2",
      info: "Un nombre premier ne se divise que par 1 et par lui-même : tous les autres pairs se divisent aussi par 2.",
      cle: ["2"], phrase: "[Tous les pairs se divisent par 2] : seul 2 s'en sort, puisque c'est lui." },
    { dessin: "or1618", court: "Nombre d'or", question: "Quelle est la valeur approchée du nombre d'or ?", choix: ["1,414", "1,618", "2,718", "3,142"], bonne: "1,618",
      info: "On le note φ. Dans la suite 1, 1, 2, 3, 5, 8, 13…, chaque nombre divisé par le précédent s'en approche.",
      cle: ["1,618", "φ"], phrase: "Son inverse a [les mêmes décimales] : 1 ÷ 1,618 = 0,618." },
    { dessin: "grosse", court: "Une grosse", question: "Combien d'objets y a-t-il dans une « grosse » ?", choix: ["12", "100", "144", "1 000"], bonne: "144",
      info: "C'est une vieille mesure du commerce, longtemps utilisée pour les boutons ou les crayons.",
      cle: ["12 × 12", "144"], phrase: "Une grosse, c'est [une douzaine de douzaines]." },
    { dessin: "mois28", court: "28 jours", question: "Combien de mois ont 28 jours ?", choix: ["1", "2", "6", "12"], bonne: "12",
      info: "Février est le seul à s'arrêter à 28 ou 29, mais tous les autres passent par le 28.",
      cle: ["12", "au moins 28"], phrase: "La question piège : [tous les mois ont au moins 28 jours]." },
    { dessin: "octet", court: "8 bits", question: "Combien de bits compte un octet ?", choix: ["4", "8", "10", "16"], bonne: "8",
      info: "Chaque bit vaut 0 ou 1 : avec 8 bits, on écrit 256 valeurs, de 0 à 255.",
      cle: ["OCTet", "8"], phrase: "[OCTet, comme octogone] : huit bits." },
    { dessin: "www", court: "www", question: "Que veut dire « www » dans une adresse internet ?", choix: ["World Wide Web", "World Web Window", "Wide Web Way", "Web Wide World"], bonne: "World Wide Web",
      info: "C'est « la toile d'araignée mondiale » : des pages reliées entre elles par des liens.",
      cle: ["W W W", "toile"], phrase: "[Web veut dire toile d'araignée] : chaque page est un nœud, chaque lien un fil." },
    { dessin: "web1989", court: "CERN", question: "Où le Web a-t-il été inventé, en 1989 ?", choix: ["Dans la Silicon Valley", "Au CERN, près de Genève", "Au MIT", "Chez IBM"], bonne: "Au CERN, près de Genève",
      info: "Tim Berners-Lee l'a imaginé pour que les physiciens partagent leurs documents.",
      cle: ["1989", "CERN"], phrase: "[L'année où le mur de Berlin tombe], le Web naît en Europe." },
    { dessin: "voyelles", court: "6 voyelles", question: "Combien de voyelles compte l'alphabet français ?", choix: ["5", "6", "7", "8"], bonne: "6",
      info: "Six lettres à l'écrit, mais on prononce en français bien plus de sons de voyelle que ça.",
      cle: ["A E I O U", "+ Y"], phrase: "A, E, I, O, U, [et Y, la sixième qu'on oublie]." },
    { dessin: "iiii", court: "IIII", question: "Sur la plupart des horloges à chiffres romains, comment s'écrit le 4 ?", choix: ["IV", "IIII", "VI", "IIV"], bonne: "IIII",
      info: "Partout ailleurs on écrit IV, mais sur les cadrans l'habitude du IIII est très ancienne.",
      cle: ["IIII", "≠ IV"], phrase: "Une explication courante : [IIII fait pendant au VIII d'en face], et le cadran paraît équilibré." },
    { dessin: "alexandrin", court: "12 syllabes", question: "Combien de syllabes compte un alexandrin ?", choix: ["8", "10", "12", "14"], bonne: "12",
      info: "C'est le vers des grandes tragédies, de Corneille à Racine.",
      cle: ["6 + 6", "12"], phrase: "[Deux moitiés de six syllabes], séparées au milieu par une pause, la césure." },
  ];
  return { DESSINS: D, VIES: V, VIES_TEXTE: VT, QUESTIONS };
}

export const LOT_04 = lot();
