/**
 * Les dessins au pointillé de Tony, pour le mot de la fin de la royale.
 *
 * Portés de la maquette « Le mot de la fin dessiné » (21 octobre 2026), en
 * unités de 360 × 240 (lib/dessins/planche.ts). Une seule idée par dessin :
 * ce qui est posé avant le premier `P.etape()` est le décor ; chaque
 * `P.etape(son)` ouvre un élément important, révélé avec son son.
 *
 * Ce sont les dix-sept dessins des questions de démo
 * (lib/duel/demo-questions.ts) : celles qu'un compte de démo joue en royale.
 * Quelle question montre quel dessin : lib/dessins/par-question.ts.
 */

import { type Couleur, dansPoly, distBord, distSeg, type Pinceau, type Pt } from "@/lib/dessins/planche";

const dist = (x: number, y: number, cx: number, cy: number) => Math.hypot(x - cx, y - cy);
const borne = (u: number) => Math.max(0, Math.min(1, u));

export const DESSINS = {
  canberra(P) {
    const S: Pt = [262, 92], M: Pt = [98, 156], k = 0.32, C: Pt = [S[0] + (M[0] - S[0]) * k, S[1] + (M[1] - S[1]) * k];
    const L = Math.hypot(M[0] - S[0], M[1] - S[1]), e = [(M[0] - S[0]) / L, (M[1] - S[1]) / L];
    const nuage = (Q: Pt, c: Couleur) => P.disque(Q[0], Q[1], 40, {
      d: 2.4, r: (x, y) => 1.2 - 0.6 * dist(x, y, Q[0], Q[1]) / 40, c,
      proba: (x, y) => 1 - 0.85 * Math.pow(dist(x, y, Q[0], Q[1]) / 40, 1.3),
      t: (x, y) => 0.3 * dist(x, y, Q[0], Q[1]) / 40,
    });
    P.etape("souffle");
    nuage(S, "rose");
    P.texte(S[0], S[1] - 54, "Sydney", { c: "encre", police: "sans", taille: 15 });
    P.etape("souffle");
    nuage(M, "bleu");
    P.texte(M[0], M[1] + 56, "Melbourne", { c: "encre", police: "sans", taille: 15 });
    P.etape("tic");
    P.ligne(S[0] + e[0] * 46, S[1] + e[1] * 46, C[0] - e[0] * 12, C[1] - e[1] * 12, { pas: 4.5, r: 0.8, c: "gris", t0: 0, t1: 0.2 });
    P.ligne(M[0] - e[0] * 46, M[1] - e[1] * 46, C[0] + e[0] * 12, C[1] + e[1] * 12, { pas: 4.5, r: 0.8, c: "gris", t0: 0, t1: 0.2 });
    P.etape("carillon");
    P.bille(C[0], C[1], 7, "encre", 0);
    P.texte(C[0], C[1] + 26, "Canberra", { c: "encre", police: "sans", taille: 17, gras: true });
  },

  hexagone(P) {
    const cx = 180, cy = 120, R = 92;
    const v = (k: number): Pt => { const a = ((-90 + 60 * k) * Math.PI) / 180; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
    const poly = [0, 1, 2, 3, 4, 5].map(v);
    ([[5, 0, "bleu"], [0, 1, "encre"], [1, 2, "encre"], [2, 3, "bleu"], [3, 4, "encre"], [4, 5, "bleu"]] as const).forEach(([a, b, c]) => {
      const A = v(a), B = v(b);
      P.etape("goutte");
      P.semer((x, y) => distSeg(x, y, A, B) < 10 && dansPoly(x, y, poly), [Math.min(A[0], B[0]) - 11, Math.min(A[1], B[1]) - 11, Math.max(A[0], B[0]) + 11, Math.max(A[1], B[1]) + 11], {
        d: 1.6, r: 0.65, c, proba: (x, y) => Math.exp(-distSeg(x, y, A, B) / 2.8),
      });
      P.ligne(A[0], A[1], B[0], B[1], { pas: 3.2, r: 1.2, c, t0: 0, t1: 0.2 });
    });
    P.etape("carillon");
    P.texte(cx, cy + 3, "6", { police: "titre", taille: 72, c: "encre" });
  },

  marches(P) {
    const xs = [84, 148, 212, 276], ch = [1, 7, 8, 9], bas = 186, pas = 18;
    ch.forEach((n, j) => {
      for (let i = 0; i < n; i++) {
        P.etape(i === n - 1 && j === 3 ? "carillon" : "goutte");
        P.bille(xs[j], bas - i * pas, 6.2, j ? "rose" : "encre", 0);
        if (i === 0) P.texte(xs[j], bas + 34, String(n), { police: "titre", taille: 32, c: "encre" });
      }
    });
  },

  aurore(P) {
    const cx = 180, hz = 156, R = 86;
    P.ligne(20, hz + 4, 340, hz + 4, { pas: 3.4, r: 0.9, c: "encre" });
    P.etape("souffle");
    // Le soleil se lève : le haut d'abord.
    P.semer((x, y) => dist(x, y, cx, hz) < R && y < hz, [cx - R, hz - R, cx + R, hz], {
      d: 1.9, r: (x, y) => 1.35 - 0.6 * dist(x, y, cx, hz) / R,
      c: (x, y) => (P.rng() < Math.pow(dist(x, y, cx, hz) / R, 1.5) ? "rose" : "jaune"),
      proba: (x, y) => 1 - 0.3 * Math.pow(dist(x, y, cx, hz) / R, 2),
      t: (x, y) => 0.6 * (1 - (hz - y) / R),
    });
    P.semer((x, y) => { const d = dist(x, y, cx, hz); return d >= R && d < R + 30 && y < hz; }, [cx - R - 30, hz - R - 30, cx + R + 30, hz], {
      d: 2.2, r: 0.6, c: "rose", proba: (x, y) => 0.7 * Math.pow(1 - (dist(x, y, cx, hz) - R) / 30, 2.2), t0: 0.4, t1: 0.7,
    });
    P.etape("carillon");
    P.texte(cx, hz + 46, "Au", { police: "titre", taille: 44, c: "encre" });
  },

  foot(P) {
    const x0 = 26, y0 = 24, x1 = 334, y1 = 196;
    P.trace([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { ferme: true, pas: 4, r: 0.6, c: "gris" });
    P.ligne(180, y0, 180, y1, { pas: 4, r: 0.6, c: "gris" });
    ([[50, [110]], [110, [44, 88, 132, 176]], [216, [44, 88, 132, 176]], [286, [88, 132]]] as const).forEach(([x, ys], j) => {
      ys.forEach((y, i) => {
        P.etape("goutte");
        P.bille(x, y, 8.5, j ? "rose" : "bleu", 0);
        if (i === 0) P.texte(x, 222, String(ys.length), { police: "titre", taille: 24, c: "encre" });
      });
    });
  },

  mars(P) {
    const cx = 180, cy = 112, R = 94, L = [-0.6, -0.7];
    const lum = (x: number, y: number) => {
      const nx = (x - cx) / R, ny = (y - cy) / R, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      return borne(((nx * L[0] + ny * L[1]) * 0.8 + nz * 0.55) / 0.92);
    };
    P.etape("souffle");
    P.semer((x, y) => dist(x, y, cx, cy) < R, [cx - R, cy - R, cx + R, cy + R], {
      d: 1.9, r: (x, y) => 0.55 + 0.4 * (1 - lum(x, y)),
      proba: (x, y) => Math.min(1, 0.1 + 0.9 * Math.pow(1 - lum(x, y), 1.3)),
      c: (x, y) => { const l = lum(x, y); return P.rng() < (1 - l) ** 2 * 0.95 ? "encre" : "rose"; },
      t: (x, y) => 0.6 * dist(x, y, cx, cy) / R,
    });
    P.etape("carillon");
    P.texte(cx, 226, "rouille", { c: "rose", police: "sans", gras: true, taille: 17 });
  },

  italie(P) {
    const pts: Pt[] = [
      [92, 22], [124, 16], [152, 20], [178, 30], [186, 44], [172, 52], [168, 64],
      [178, 82], [196, 102], [214, 118], [238, 126], [252, 124], [248, 138],
      [262, 146], [284, 156], [304, 168], [316, 182], [306, 186], [290, 178], [276, 176],
      [262, 168], [258, 178], [262, 194], [256, 210], [246, 224], [238, 222], [240, 206], [232, 190],
      [222, 176], [204, 160], [184, 146], [164, 128], [148, 108], [132, 90], [120, 80], [104, 78], [86, 72], [80, 52], [84, 34],
    ];
    P.etape("souffle");
    P.semer((x, y) => dansPoly(x, y, pts), [78, 14, 318, 226], { d: 1.9, r: 0.75, c: "bleu", proba: (x, y) => 0.3 + 0.7 * Math.exp(-distBord(x, y, pts) / 6), t: (x, y) => 0.6 * (y - 14) / 212 });
    P.trace(pts, { ferme: true, pas: 2.8, r: 0.75, c: "encre", t0: 0, t1: 0.6 });
    P.etape("tic");
    [[214, 216], [222, 222], [214, 228]].forEach(([y1, y2]) => P.ligne(236, y1, 226, y2, { pas: 2.4, r: 0.7, c: "gris", t0: 0, t1: 0.1 }));
    P.etape("carillon");
    P.bille(206, 222, 13, "rose", 0);
  },

  dents(P) {
    const types = "MMMPPCIIIICPPMMM" as const, taille = { M: 7, P: 5.8, C: 5.8, I: 5 }, coul: Record<string, Couleur> = { M: "vert", P: "bleu", C: "rose", I: "encre" };
    // Quart par quart, de l'incisive à la dernière molaire : 2, 1, 2, 3.
    ([[106, 1, [7, 6, 5, 4, 3, 2, 1, 0]], [106, 1, [8, 9, 10, 11, 12, 13, 14, 15]], [134, -1, [7, 6, 5, 4, 3, 2, 1, 0]], [134, -1, [8, 9, 10, 11, 12, 13, 14, 15]]] as const).forEach(([cy, sens, ks]) => {
      ks.forEach((k) => {
        const a = Math.PI - 0.16 - ((Math.PI - 0.32) * k) / 15;
        P.etape(types[k] === "M" ? "tic" : "goutte");
        P.bille(180 + 118 * Math.cos(a), cy - sens * 80 * Math.sin(a), taille[types[k] as keyof typeof taille], coul[types[k]], 0);
      });
    });
    P.etape("carillon");
    P.texte(180, 121, "8 × 4", { police: "titre", taille: 28, c: "encre" });
  },

  vatican(P) {
    const cx = 190, cy = 116, R = 94, V = [160, 106];
    P.disque(cx, cy, R, {
      d: 2.3, r: (x, y) => 0.75 - 0.25 * dist(x, y, cx, cy) / R, c: "pale",
      proba: (x, y) => (dist(x, y, V[0], V[1]) < 10 ? 0 : 0.92 - 0.82 * Math.pow(dist(x, y, cx, cy) / R, 0.7)),
    });
    P.cercle(cx, cy, R, { pas: 3.2, r: 0.5, c: "gris" });
    P.texte(cx, cy + R + 16, "Rome", { c: "encre", police: "sans", taille: 15 });
    P.etape("goutte");
    P.cercle(V[0], V[1], 13, { pas: 2.8, r: 0.85, c: "rose", t0: 0, t1: 0.3 });
    P.etape("carillon");
    P.point(V[0], V[1], 1.8, "rose", 0);
    P.texte(V[0] - 20, V[1], "Vatican", { aligne: "right", c: "rose", police: "sans", gras: true, taille: 15 });
  },

  pieces(P) {
    const xs = [66, 180, 294], cy = 98, R = 48, c3: Couleur[] = ["rose", "bleu", "vert"], sym = ["¥", "¥", "₩"], mots = ["yen", "yuan", "won"];
    xs.forEach((x, i) => {
      P.etape("goutte");
      P.semer((px, py) => { const d = dist(px, py, x, cy); return d <= R && d > R - 8; }, [x - R, cy - R, x + R, cy + R], {
        d: 1.4, r: 0.6, c: c3[i], proba: (px, py) => 0.35 + 0.65 * (dist(px, py, x, cy) - (R - 8)) / 8,
        t: (px, py) => 0.25 * ((Math.atan2(py - cy, px - x) + Math.PI) / (2 * Math.PI)),
      });
      P.texte(x, cy + 2, sym[i], { police: "sans", taille: 42, gras: true, c: c3[i] });
      P.texte(x, cy + R + 22, mots[i], { police: "sans", taille: 17, gras: true, c: "encre" });
    });
    P.etape("carillon");
    P.texte(180, 222, "= « rond »", { c: "encre", police: "sans", taille: 17 });
  },

  soleil(P) {
    const cx = 180, cy = 120;
    P.etape("souffle");
    P.disque(cx, cy, 34, {
      d: 1.8, r: (x, y) => 0.9 - 0.3 * dist(x, y, cx, cy) / 34,
      c: (x, y) => (P.rng() < Math.pow(dist(x, y, cx, cy) / 34, 1.4) ? "rose" : "jaune"),
      proba: (x, y) => 1 - 0.35 * Math.pow(dist(x, y, cx, cy) / 34, 2),
      t: (x, y) => 0.3 * dist(x, y, cx, cy) / 34,
    });
    // Un rayon par année de règne.
    for (let k = 0; k < 72; k++) {
      const a = ((-90 + k * 5) * Math.PI) / 180;
      P.etape("tic");
      for (let j = 0; j < 7; j++) { const rr = 46 + j * 8; P.point(cx + rr * Math.cos(a), cy + rr * Math.sin(a), 1.3 - j * 0.12, j < 3 ? "jaune" : "rose", j * 0.015); }
    }
    P.etape("carillon");
    P.texte(cx, cy + 2, "72", { police: "titre", taille: 30, c: "encre" });
  },

  arbre(P) {
    P.semer((x, y) => x > 171 && x < 189 && y > 146 && y < 219, [171, 146, 189, 219], { d: 1.5, r: 0.6, c: "encre", proba: (x) => 0.25 + 0.75 * Math.pow((x - 171) / 18, 1.4) });
    const houppier = [[180, 92, 50], [142, 118, 34], [218, 118, 34]];
    const ombre = (x: number, y: number) => borne(0.5 + ((x - 180) / 76) * 0.55 + ((y - 102) / 56) * 0.75);
    P.semer((x, y) => houppier.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < r * r), [108, 42, 252, 152], {
      d: 1.9, r: (x, y) => 0.6 + 0.35 * ombre(x, y),
      c: (x, y) => (P.rng() < ombre(x, y) ** 2 * 0.45 ? "encre" : "vert"),
      proba: (x, y) => 0.2 + 0.8 * ombre(x, y),
    });
    for (let i = 0; i < 4; i++) {
      const x = 30 + i * 20, y = 108 + 8 * Math.sin(i * 1.3);
      P.etape("goutte");
      P.point(x - 5, y, 2, "rose", 0); P.point(x, y, 2.6, "encre", 0); P.point(x + 5, y, 2, "rose", 0);
      if (i === 0) P.texte(60, 146, "CO₂", { c: "encre", police: "sans", gras: true, taille: 18 });
    }
    for (let i = 0; i < 3; i++) {
      const x = 272 + i * 26, y = 108 + 8 * Math.sin(i * 1.3 + 0.5);
      P.etape(i === 2 ? "carillon" : "goutte");
      P.point(x - 2.8, y, 2, "rose", 0); P.point(x + 2.8, y, 2, "rose", 0);
      if (i === 0) P.texte(298, 146, "O₂", { c: "encre", police: "sans", gras: true, taille: 18 });
    }
  },

  os(P) {
    const par = 20, e = 14.2, x0 = 180 - ((par - 1) * e) / 2, y0 = 30;
    for (let i = 0; i < 206; i++) {
      P.etape(i < 106 ? "goutte" : "tic");
      P.bille(x0 + (i % par) * e, y0 + Math.floor(i / par) * e, 4.9, i < 106 ? "rose" : "pale", 0);
    }
    P.etape("carillon");
    P.texte(180, 214, "106 dans les mains et les pieds", { c: "rose", police: "sans", gras: true, taille: 16 });
  },

  pacifique(P) {
    P.etape("souffle");
    P.spirale(100, 108, 165, { ecart: 5, r: (u) => 2.3 - 1.2 * Math.sqrt(u), c: "bleu", t0: 0, t1: 0.7 });
    P.texte(100, 198, "Pacifique", { c: "encre", police: "sans", gras: true, taille: 16 });
    P.etape("souffle");
    P.spirale(264, 108, 149, { ecart: 5, r: (u) => 2.3 - 1.2 * Math.sqrt(u), c: "vert", t0: 0, t1: 0.7 });
    P.texte(264, 198, "toutes les terres", { c: "encre", police: "sans", gras: true, taille: 16 });
    P.etape("carillon");
    P.texte(182, 108, ">", { police: "titre", taille: 38, c: "encre" });
  },

  sahara(P) {
    P.etape("souffle");
    P.spirale(104, 106, 142, { ecart: 5, r: (u) => 2.3 - 1.2 * Math.sqrt(u), c: "bleu", t0: 0, t1: 0.7 });
    P.texte(104, 196, "Antarctique", { c: "bleu", police: "sans", gras: true, taille: 16 });
    P.etape("carillon");
    P.spirale(264, 106, 92, { ecart: 5, r: (u) => 2.3 - 1.2 * Math.sqrt(u), c: (u) => (P.rng() < 0.7 * u ** 1.3 ? "jaune" : "rose"), t0: 0, t1: 0.5 });
    P.texte(264, 196, "Sahara", { c: "rose", police: "sans", gras: true, taille: 16 });
  },

  echiquier(P) {
    const s = 25, x0 = 180 - 4 * s, y0 = 120 - 4 * s;
    for (let i = 0; i <= 8; i++) {
      P.ligne(x0 + i * s, y0, x0 + i * s, y0 + 8 * s, { pas: 3, r: 0.45, c: "pale" });
      P.ligne(x0, y0 + i * s, x0 + 8 * s, y0 + i * s, { pas: 3, r: 0.45, c: "pale" });
    }
    // Case après case, les grains doublent.
    for (let i = 0; i < 64; i++) {
      const cxl = x0 + (i % 8) * s, cyl = y0 + Math.floor(i / 8) * s;
      P.etape(i < 7 ? "goutte" : "tic");
      if (i < 7) {
        const n = 2 ** i, k = Math.ceil(Math.sqrt(n)), rangs = Math.ceil(n / k), pas = (s - 6) / k, r = Math.min(2.2, pas * 0.32), dy = ((k - rangs) * pas) / 2;
        for (let j = 0; j < n; j++) P.point(cxl + 3 + pas * ((j % k) + 0.5), cyl + 3 + dy + pas * (Math.floor(j / k) + 0.5), r, "rose", 0);
      } else {
        const f = Math.pow((i - 7) / 56, 0.7);
        P.semer(() => true, [cxl + 1.5, cyl + 1.5, cxl + s - 1.5, cyl + s - 1.5], { d: 1.5, r: 0.5 + 0.15 * f, c: "encre", proba: () => 0.18 + 0.82 * f, essais: 8, t0: 0, t1: 0.05 });
      }
    }
  },

  barometre(P) {
    const o = { pas: 3, r: 0.75, c: "gris" } as const;
    P.trace([[84, 176], [84, 220], [276, 220], [276, 176]], o);
    P.trace([[168, 202], [168, 30], [192, 30], [192, 202]], o);
    P.etape("goutte");
    const fleche = (x: number) => {
      P.ligne(x, 80, x, 182, { pas: 3.4, r: 1, c: "bleu", t0: 0, t1: 0.25 });
      for (let j = 1; j <= 4; j++) { P.point(x - j * 1.7, 182 - j * 1.9, 1, "bleu", 0.25); P.point(x + j * 1.7, 182 - j * 1.9, 1, "bleu", 0.25); }
    };
    fleche(108);
    P.texte(112, 62, "poids de l'air", { c: "bleu", police: "sans", gras: true, taille: 14 });
    P.etape("goutte");
    fleche(140);
    // Le mercure monte dans le tube.
    P.etape("souffle");
    P.semer((x, y) => !(x > 165 && x < 195 && y < 206), [87, 188, 273, 218], { d: 1.6, r: 0.6, c: "encre", proba: (x, y) => 0.45 + 0.55 * (y - 188) / 30, t0: 0, t1: 0.15 });
    P.semer(() => true, [170.5, 66, 189.5, 204], { d: 1.5, r: 0.6, c: "encre", proba: (x) => 0.35 + 0.65 * Math.pow(Math.abs(x - 180) / 9.5, 1.4), t: (x, y) => 0.15 + (0.7 * (204 - y)) / 138 });
    P.etape("carillon");
    P.ligne(212, 66, 212, 190, { pas: 3, r: 0.75, c: "rose", t0: 0, t1: 0.15 });
    P.ligne(206, 66, 218, 66, { pas: 2, r: 0.75, c: "rose" });
    P.ligne(206, 190, 218, 190, { pas: 2, r: 0.75, c: "rose" });
    P.texte(226, 128, "76 cm", { aligne: "left", c: "encre", police: "sans", gras: true, taille: 18 });
  },
} satisfies Record<string, (P: Pinceau) => void>;

export type NomDeDessin = keyof typeof DESSINS;

export const estUnDessin = (nom: string): nom is NomDeDessin => Object.hasOwn(DESSINS, nom);
