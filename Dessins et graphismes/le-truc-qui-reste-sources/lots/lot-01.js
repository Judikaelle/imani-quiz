/* Vingt-cinq questions nouvelles, et leurs dessins au pointillé (27 octobre 2026).
   Elles ne sont ni dans le lot de démo, ni dans « Points de mémoire ». Les dessins
   utilisent le pinceau du jeu (lib/dessins/planche.ts) : ce qui précède le premier
   P.etape() est le décor, chaque P.etape(son) ouvre un élément important. */
LOTS.push((() => {
  const { dansPoly, distBord } = Moteur;
  const dist = (x, y, a, b) => Math.hypot(x - a, y - b);
  const borne = (u) => Math.max(0, Math.min(1, u));
  const poly = (n, cx, cy, R, rot = 0) => Array.from({ length: n }, (_, k) => { const a = rot + (2 * Math.PI * k) / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
  const boite = (pts, m = 2) => [Math.min(...pts.map((p) => p[0])) - m, Math.min(...pts.map((p) => p[1])) - m, Math.max(...pts.map((p) => p[0])) + m, Math.max(...pts.map((p) => p[1])) + m];
  // Un aplat au pointillé : serré au bord, clairsemé dedans — la règle de tous les dessins.
  const aplat = (P, pts, c, o = {}) => P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 1.7, r: 0.7, c, proba: (x, y) => (o.fond ?? 0.3) + (1 - (o.fond ?? 0.3)) * Math.exp(-distBord(x, y, pts) / (o.bord ?? 4)), ...o });
  // Une sphère éclairée d'en haut à gauche : l'ombre se fait en serrant les grains.
  const sphere = (P, cx, cy, R, clair, sombre, o = {}) => P.semer((x, y) => dist(x, y, cx, cy) <= R, [cx - R, cy - R, cx + R, cy + R], {
    d: o.d ?? 1.8,
    r: (x, y) => 0.5 + 0.45 * borne(dist(x, y, cx - R * 0.4, cy - R * 0.45) / (R * 1.5)),
    c: (x, y) => (P.rng() < borne(dist(x, y, cx - R * 0.4, cy - R * 0.45) / (R * 1.5)) ** 2 * 0.9 ? sombre : clair),
    proba: (x, y) => 0.12 + 0.88 * borne(dist(x, y, cx - R * 0.4, cy - R * 0.45) / (R * 1.4)),
    t: o.t ?? ((x, y) => (0.4 * dist(x, y, cx, cy)) / R),
  });
  const etoile = (P, cx, cy, R, c, t = 0) => {
    const pts = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5; const r = k % 2 ? R * 0.42 : R; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 1.15, r: 0.6, c, t: () => t + P.rng() * 0.05 });
  };
  const bords = (P, pts, c, son = "goutte") => pts.forEach((A, k) => {
    const B = pts[(k + 1) % pts.length];
    P.etape(son);
    P.ligne(A[0], A[1], B[0], B[1], { pas: 2.6, r: 1.25, c, t0: 0, t1: 0.2 });
  });
  const nuage = (P, Q, c) => P.disque(Q[0], Q[1], 40, {
    d: 2.4, r: (x, y) => 1.2 - (0.6 * dist(x, y, Q[0], Q[1])) / 40, c,
    proba: (x, y) => 1 - 0.85 * Math.pow(dist(x, y, Q[0], Q[1]) / 40, 1.3),
    t: (x, y) => (0.3 * dist(x, y, Q[0], Q[1])) / 40,
  });

  /* ---------------- Les dessins ---------------- */
  const D = {};

  D.araignee = (P) => {
    const cx = 180, y1 = 104, y2 = 140;
    P.ligne(cx, 0, cx, y1 - 16, { pas: 3, r: 0.55, c: "gris" });
    P.etape("souffle");
    sphere(P, cx, y1, 15, "encre", "encre", { d: 1.5 });
    P.etape("souffle");
    sphere(P, cx, y2, 23, "encre", "encre", { d: 1.5 });
    const pattes = [[[44, -36], [70, -66]], [[54, -16], [90, -22]], [[52, 6], [88, 30]], [[42, 22], [68, 68]]];
    pattes.forEach(([K, F], k) => [-1, 1].forEach((s) => {
      P.etape("tic");
      P.trace([[cx + s * 9, y1 - 4 + k * 4], [cx + s * K[0], y1 + K[1]], [cx + s * F[0], y1 + F[1]]], { pas: 2.4, r: 0.85, c: "encre", t0: 0, t1: 0.16 });
    }));
    P.etape("carillon");
    P.texte(cx, 214, "8 pattes", { police: "titre", taille: 28, c: "rose" });
  };

  const BULLES = [[222, 0.0], [246, 0.37], [270, 0.71], [292, 0.18], [258, 0.55], [234, 0.86]];
  D.ebullition = (P) => {
    const o = { pas: 3, r: 0.7, c: "gris" };
    P.trace([[102, 184], [102, 40], [118, 40], [118, 184]], o);
    P.cercle(110, 198, 17, o);
    P.ligne(92, 172, 100, 172, o);
    P.ligne(92, 62, 100, 62, o);
    P.texte(86, 172, "0 °C", { aligne: "right", c: "gris", police: "sans", taille: 13 });
    P.trace([[196, 118], [208, 202], [312, 202], [324, 118]], o);
    P.etape("souffle");
    P.disque(110, 198, 13, { d: 1.6, r: 0.75, c: "rose" });
    P.semer(() => true, [105, 62, 115, 190], { d: 1.5, r: 0.7, c: "rose", t: (x, y) => (0.9 * (190 - y)) / 128 });
    P.etape("souffle");
    const eau = [[200, 132], [320, 132], [311, 199], [209, 199]];
    aplat(P, eau, "bleu", { fond: 0.35, bord: 3 });
    BULLES.forEach(([x]) => {
      P.etape("tic");
      P.cercle(x, 190, 4.5, { pas: 2.2, r: 0.6, c: "indigo" });
    });
    P.etape("carillon");
    P.texte(126, 62, "100 °C", { aligne: "left", c: "rose", police: "sans", gras: true, taille: 17 });
  };

  D.lune = (P) => {
    const cx = 180, cy = 120, R = 86;
    P.cercle(cx, cy, R, { pas: 4, r: 0.55, c: "pale" });
    P.bille(cx, cy, 16, "bleu", 0);
    P.texte(cx, cy + 32, "Terre", { c: "gris", police: "sans", taille: 13 });
    for (let k = 0; k < 8; k++) {
      const phi = (k * Math.PI) / 4, a = -(k * Math.PI) / 4, mx = cx + R * Math.cos(a), my = cy + R * Math.sin(a), r = 14;
      P.etape("goutte");
      P.semer((x, y) => dist(x, y, mx, my) <= r, [mx - r, my - r, mx + r, my + r], {
        d: 1.3, r: 0.6,
        c: (x, y) => { const nx = (x - mx) / r, ny = (y - my) / r, b = Math.cos(phi) * Math.sqrt(Math.max(0, 1 - ny * ny)); return (phi <= Math.PI ? nx > b : nx < -b) ? "jaune" : "pale"; },
        proba: (x, y) => { const nx = (x - mx) / r, ny = (y - my) / r, b = Math.cos(phi) * Math.sqrt(Math.max(0, 1 - ny * ny)); return (phi <= Math.PI ? nx > b : nx < -b) ? 1 : 0.3; },
      });
    }
    P.etape("carillon");
    P.texte(cx + R + 4, cy - R + 4, "≈ 1 mois", { aligne: "left", c: "encre", police: "sans", gras: true, taille: 15 });
  };

  const corps = (x, y) => dist(x, y, 110, 54) < 17 || (x > 86 && x < 134 && y > 76 && y < 146) || (x > 70 && x < 84 && y > 80 && y < 144) || (x > 136 && x < 150 && y > 80 && y < 144) || (x > 89 && x < 107 && y >= 146 && y < 212) || (x > 113 && x < 131 && y >= 146 && y < 212);
  D.peau = (P) => {
    P.trace([[220, 28], [306, 28], [306, 212], [220, 212]], { ferme: true, pas: 3, r: 0.7, c: "gris" });
    P.point(294, 122, 2.2, "gris");
    P.etape("souffle");
    const e = 2.4;
    P.semer(corps, [64, 34, 156, 214], {
      d: 1.25, r: 0.75, c: "rose",
      proba: (x, y) => (!corps(x + e, y) || !corps(x - e, y) || !corps(x, y + e) || !corps(x, y - e) ? 1 : 0),
      t: (x, y) => (0.6 * (y - 34)) / 180,
    });
    P.etape("souffle");
    P.semer(() => true, [223, 31, 303, 209], { d: 2.3, r: 0.75, c: "rose", proba: () => 0.55, t: (x) => (0.7 * (x - 223)) / 80 });
    P.etape("carillon");
    P.texte(263, 120, "2 m²", { police: "titre", taille: 34, c: "encre" });
  };

  D.stop = (P) => {
    const pts = poly(8, 180, 120, 96, Math.PI / 8);
    P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 2, r: 0.7, c: "rouge", proba: (x, y) => 0.22 + 0.78 * Math.exp(-distBord(x, y, pts) / 7) });
    bords(P, pts, "rouge");
    P.etape("carillon");
    P.texte(180, 124, "STOP", { police: "titre", taille: 50, c: "pale" });
  };

  const BALEINE = [[302, 108], [292, 90], [262, 80], [204, 78], [150, 84], [110, 94], [84, 102], [64, 104], [50, 90], [38, 80], [42, 98], [48, 110], [38, 128], [56, 122], [70, 114], [96, 120], [140, 128], [200, 132], [252, 128], [286, 120]];
  D.baleine = (P) => {
    P.etape("souffle");
    P.semer((x, y) => dansPoly(x, y, BALEINE), boite(BALEINE), {
      d: 1.7, r: 0.75, c: (x, y) => (y > 116 && P.rng() < 0.7 ? "pale" : "bleu"),
      proba: (x, y) => 0.3 + 0.7 * Math.exp(-distBord(x, y, BALEINE) / 4), t: (x) => (0.6 * (x - 38)) / 264,
    });
    P.point(274, 98, 2.2, "encre", 0.6);
    P.etape("tic");
    for (let k = 0; k < 24; k++) { const a = -Math.PI / 2 + (k / 23 - 0.5) * 1.1, r = 10 + (k % 6) * 6; P.point(250 + r * Math.cos(a), 74 + r * Math.sin(a), 1.1, "indigo", (k % 6) * 0.03); }
    [[38, 143], [143, 248], [248, 300]].forEach(([a, b], k) => {
      P.etape("goutte");
      P.trace([[a + 2, 150], [b - 2, 150], [b - 2, 184], [a + 2, 184]], { ferme: true, pas: 2.8, r: 0.7, c: "gris", t0: 0, t1: 0.2 });
      for (let x = a + 10; x < b - 10; x += 14) P.point(x, 162, 1.6, "gris", 0.2);
      if (k === 0) P.texte((a + b) / 2, 197, "un bus : 12 m", { c: "gris", police: "sans", taille: 12 });
    });
    P.etape("carillon");
    P.ligne(38, 214, 302, 214, { pas: 3, r: 0.85, c: "rose", t0: 0, t1: 0.25 });
    P.ligne(38, 208, 38, 220, { pas: 2, r: 0.85, c: "rose" });
    P.ligne(302, 208, 302, 220, { pas: 2, r: 0.85, c: "rose" });
    P.texte(170, 228, "30 m", { c: "rose", police: "sans", gras: true, taille: 16 });
  };

  D.secondes = (P) => {
    const x0 = 34, y0 = 20, e = 3.4;
    for (let i = 0; i < 60; i++) {
      P.etape(i === 59 ? "carillon" : "tic");
      for (let j = 0; j < 60; j++) P.point(x0 + j * e, y0 + i * e, 0.8, i % 10 === 9 ? "rose" : "encre", j * 0.003);
    }
    P.texte(300, 104, "3 600", { police: "titre", taille: 40, c: "encre" });
    P.texte(300, 144, "60 × 60", { c: "rose", police: "sans", gras: true, taille: 16 });
  };

  const O = [180, 146], HG = [131, 106], HD = [229, 106];
  D.eau = (P) => {
    P.etape("souffle");
    sphere(P, O[0], O[1], 42, "rouge", "encre");
    P.texte(O[0], O[1] + 2, "O", { police: "sans", gras: true, taille: 30, c: "encre" });
    [HG, HD].forEach((H, k) => {
      P.etape("goutte");
      P.ligne(O[0] + (H[0] - O[0]) * 0.55, O[1] + (H[1] - O[1]) * 0.55, H[0] + (O[0] - H[0]) * 0.28, H[1] + (O[1] - H[1]) * 0.28, { pas: 3, r: 0.9, c: "gris" });
      sphere(P, H[0], H[1], 22, "bleu", "indigo");
      P.texte(H[0], H[1] + 1, "H", { police: "sans", gras: true, taille: 20, c: "encre" });
    });
    P.etape("carillon");
    P.texte(180, 220, "H₂O", { c: "encre", police: "sans", gras: true, taille: 18 });
  };

  D.piano = (P) => {
    const x0 = 20, w = 320 / 52, y0 = 66, y1 = 170;
    P.ligne(x0, y0, x0 + 320, y0, { pas: 3, r: 0.6, c: "gris" });
    P.ligne(x0, y1, x0 + 320, y1, { pas: 3, r: 0.6, c: "gris" });
    P.ligne(x0, y0, x0, y1, { pas: 3, r: 0.6, c: "gris" });
    for (let i = 0; i < 52; i++) {
      P.etape("tic");
      P.ligne(x0 + (i + 1) * w, y0, x0 + (i + 1) * w, y1, { pas: 3.2, r: 0.55, c: "gris" });
    }
    // De la-0 au do-8 : une noire après la, do, ré, fa et sol.
    const apres = [true, false, true, true, false, true, true];
    for (let i = 0; i < 51; i++) {
      if (!apres[i % 7]) continue;
      const x = x0 + (i + 1) * w;
      P.etape("goutte");
      P.semer(() => true, [x - w * 0.32, y0 + 1, x + w * 0.32, y0 + 62], { d: 1.2, r: 0.55, c: "encre", t0: 0, t1: 0.04 });
    }
    P.etape("carillon");
    P.texte(180, 200, "52 + 36 = 88", { c: "encre", police: "sans", gras: true, taille: 18 });
  };

  D.europe = (P) => {
    P.semer(() => true, [30, 20, 330, 220], { d: 2.6, r: 0.75, c: "indigo", proba: (x, y) => 0.55 + 0.45 * Math.exp(-Math.min(x - 30, 330 - x, y - 20, 220 - y) / 4) });
    for (let k = 0; k < 12; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 6;
      P.etape(k === 11 ? "carillon" : "goutte");
      etoile(P, 180 + 68 * Math.cos(a), 120 + 68 * Math.sin(a), 11, "jaune");
    }
    P.texte(180, 122, "12", { police: "titre", taille: 34, c: "jaune" });
  };

  D.ottawa = (P) => {
    const T = [98, 160], Mo = [266, 84], k = 0.7, C = [T[0] + (Mo[0] - T[0]) * k, T[1] + (Mo[1] - T[1]) * k];
    const L = Math.hypot(Mo[0] - T[0], Mo[1] - T[1]), e = [(Mo[0] - T[0]) / L, (Mo[1] - T[1]) / L];
    P.etape("souffle");
    nuage(P, T, "rose");
    P.texte(T[0], T[1] + 56, "Toronto", { c: "encre", police: "sans", taille: 15 });
    P.etape("souffle");
    nuage(P, Mo, "bleu");
    P.texte(Mo[0], Mo[1] - 54, "Montréal", { c: "encre", police: "sans", taille: 15 });
    P.etape("tic");
    P.ligne(T[0] + e[0] * 46, T[1] + e[1] * 46, C[0] - e[0] * 12, C[1] - e[1] * 12, { pas: 4.5, r: 0.8, c: "gris", t0: 0, t1: 0.2 });
    P.ligne(Mo[0] - e[0] * 46, Mo[1] - e[1] * 46, C[0] + e[0] * 12, C[1] + e[1] * 12, { pas: 4.5, r: 0.8, c: "gris", t0: 0, t1: 0.2 });
    P.etape("carillon");
    P.bille(C[0], C[1], 7, "encre", 0);
    P.texte(C[0], C[1] + 26, "Ottawa", { c: "encre", police: "sans", taille: 17, gras: true });
  };

  D.lune1969 = (P) => {
    P.semer((x, y) => y > 176 + 0.0009 * (x - 180) ** 2, [0, 170, 360, 240], { d: 2.2, r: 0.7, c: "gris", proba: (x, y) => 0.35 + 0.65 * borne((y - 176) / 40) });
    P.etape("souffle");
    const pied = (x, y) => ((x - 180) / 64) ** 2 + ((y - 196) / 18) ** 2 < 1;
    P.semer(pied, [116, 178, 244, 214], { d: 1.5, r: 0.7, c: "encre", proba: (x) => (Math.floor((x - 116) / 7) % 2 ? 0.15 : 0.95), t: (x) => (0.5 * (x - 116)) / 128 });
    P.etape("goutte");
    P.texte(132, 84, "19", { police: "titre", taille: 58, c: "encre" });
    P.etape("goutte");
    P.texte(200, 84, "6", { police: "titre", taille: 58, c: "rose" });
    P.etape("carillon");
    P.texte(244, 84, "9", { police: "titre", taille: 58, c: "rose" });
  };

  D.femur = (P) => {
    const ys = [20, 70, 120, 170, 220];
    P.ligne(70, 20, 70, 220, { pas: 3.2, r: 0.55, c: "gris" });
    ys.forEach((y) => P.ligne(62, y, 78, y, { pas: 2.5, r: 0.6, c: "gris" }));
    [0, 1, 3].forEach((k) => {
      P.etape("tic");
      P.semer(() => true, [64, ys[k] + 3, 76, ys[k + 1] - 3], { d: 2, r: 0.6, c: "pale" });
    });
    P.etape("souffle");
    const os = (x, y) => (x > 140 && x < 304 && Math.abs(y - 120) < 9) || dist(x, y, 136, 110) < 15 || dist(x, y, 140, 132) < 12 || dist(x, y, 308, 112) < 13 || dist(x, y, 308, 130) < 13;
    const e = 2.2;
    P.semer(os, [118, 94, 324, 146], {
      d: 1.3, r: 0.7, c: "rose",
      proba: (x, y) => (!os(x + e, y) || !os(x - e, y) || !os(x, y + e) || !os(x, y - e) ? 1 : 0.28),
      t: (x) => (0.5 * (x - 118)) / 206,
    });
    P.texte(222, 158, "fémur", { c: "rose", police: "sans", gras: true, taille: 16 });
    P.etape("carillon");
    P.semer(() => true, [64, 123, 76, 167], { d: 1.4, r: 0.75, c: "rose" });
    P.texte(98, 146, "¼", { police: "titre", taille: 30, c: "rose" });
  };

  const GOUTTES = [[150, 146, 42], [236, 166, 22], [280, 180, 11], [204, 184, 8], [86, 186, 9]];
  D.mercure = (P) => {
    P.ligne(30, 194, 330, 194, { pas: 3.4, r: 0.6, c: "pale" });
    GOUTTES.forEach(([x, y, R], k) => {
      P.etape(k ? "goutte" : "souffle");
      sphere(P, x, y, R, "gris", "indigo", { d: R > 20 ? 1.6 : 1.1 });
    });
    P.etape("carillon");
    P.texte(290, 70, "gèle à −39 °C", { c: "encre", police: "sans", gras: true, taille: 16 });
  };

  const AVANTS = [[256, 98], [256, 120], [256, 142], [236, 109], [236, 131], [232, 86], [232, 154], [214, 120]];
  const ARRIERES = [[196, 160], [176, 172], [156, 184], [136, 196], [116, 208], [196, 64], [92, 140]];
  D.rugby = (P) => {
    P.ligne(20, 30, 340, 30, { pas: 4, r: 0.55, c: "pale" });
    P.ligne(20, 226, 340, 226, { pas: 4, r: 0.55, c: "pale" });
    P.ligne(272, 30, 272, 226, { pas: 4, r: 0.55, c: "pale" });
    AVANTS.forEach(([x, y]) => { P.etape("goutte"); P.bille(x, y, 8, "rose", 0); });
    P.texte(250, 172, "8 avants", { c: "rose", police: "sans", gras: true, taille: 15 });
    ARRIERES.forEach(([x, y], k) => { P.etape(k === 6 ? "carillon" : "goutte"); P.bille(x, y, 8, "bleu", 0); });
    P.texte(84, 186, "7 arrières", { c: "bleu", police: "sans", gras: true, taille: 15 });
  };

  const SAT = { cx: 180, cy: 122, R: 50, a: 132, b: 30, tilt: -0.2 };
  const dansAnneau = (x, y) => {
    const dx = x - SAT.cx, dy = y - SAT.cy, c = Math.cos(-SAT.tilt), s = Math.sin(-SAT.tilt);
    const u = (dx * c - dy * s) / SAT.a, v = (dx * s + dy * c) / SAT.b, rho = Math.hypot(u, v);
    return { rho, u, v, dans: rho > 0.66 && rho < 1 && !(rho > 0.84 && rho < 0.88) };
  };
  D.saturne = (P) => {
    const anneau = (devant) => P.semer((x, y) => { const q = dansAnneau(x, y); return q.dans && (devant ? q.v > 0 : q.v <= 0 && dist(x, y, SAT.cx, SAT.cy) > SAT.R); }, [30, 70, 330, 174], {
      d: 1.5, r: 0.6, c: (x, y) => (dansAnneau(x, y).rho > 0.86 ? "gris" : "orange"), proba: () => 0.75,
      t: (x) => (0.4 * (x - 30)) / 300,
    });
    P.etape("souffle");
    anneau(false);
    P.etape("souffle");
    P.semer((x, y) => dist(x, y, SAT.cx, SAT.cy) <= SAT.R && !(dansAnneau(x, y).dans && dansAnneau(x, y).v > 0), [130, 72, 230, 172], {
      d: 1.6,
      r: (x, y) => 0.5 + 0.45 * borne(dist(x, y, 160, 100) / 75),
      c: (x, y) => (Math.floor((y - 72) / 11) % 2 ? "jaune" : P.rng() < 0.5 ? "orange" : "jaune"),
      proba: (x, y) => 0.15 + 0.85 * borne(dist(x, y, 160, 100) / 72),
      t: (x, y) => (0.4 * dist(x, y, SAT.cx, SAT.cy)) / SAT.R,
    });
    P.etape("carillon");
    anneau(true);
  };

  const GROENLAND = [[120, 30], [170, 18], [232, 20], [270, 34], [264, 60], [252, 82], [248, 112], [234, 142], [216, 172], [198, 200], [186, 224], [172, 202], [152, 178], [136, 148], [120, 122], [106, 92], [100, 62], [106, 40]];
  const HEXAS = [[150, 62], [208, 56], [184, 104], [196, 150]];
  D.groenland = (P) => {
    P.etape("souffle");
    aplat(P, GROENLAND, "bleu", { fond: 0.18, bord: 3, d: 1.9, t: (x, y) => (0.5 * (y - 18)) / 206 });
    HEXAS.forEach(([x, y], k) => {
      P.etape(k === 3 ? "carillon" : "goutte");
      const h = poly(6, x, y, 21, -Math.PI / 2);
      aplat(P, h, "rose", { fond: 0.35, bord: 2.5, d: 1.4, r: 0.65, t: () => P.rng() * 0.15 });
    });
    P.texte(298, 196, "4 × la France", { c: "rose", police: "sans", gras: true, taille: 15 });
  };

  const FACES = [[92, 108], [268, 108]];
  D.de = (P) => {
    const carre = (cx, cy) => { const s = 46, r = 12, pts = []; for (let k = 0; k < 4; k++) { const ccx = cx + (k === 0 || k === 3 ? s - r : -(s - r)), ccy = cy + (k < 2 ? s - r : -(s - r)); for (let j = 0; j <= 6; j++) { const a = (k * Math.PI) / 2 + (j * Math.PI) / 12; pts.push([ccx + r * Math.cos(a), ccy + r * Math.sin(a)]); } } return pts; };
    const pips = [[[-22, -22], [22, 22]], [[-22, -22], [22, -22], [0, 0], [-22, 22], [22, 22]]];
    FACES.forEach(([cx, cy], k) => {
      P.etape("souffle");
      P.trace(carre(cx, cy), { ferme: true, pas: 2.6, r: 0.85, c: "encre", t0: 0, t1: 0.25 });
      pips[k].forEach(([dx, dy]) => { P.etape("goutte"); P.bille(cx + dx, cy + dy, 7.5, "encre", 0); });
      if (!k) { P.etape("tic"); P.texte(180, 110, "+", { police: "titre", taille: 40, c: "gris" }); }
    });
    P.etape("carillon");
    P.texte(180, 206, "= 7", { police: "titre", taille: 42, c: "rose" });
  };

  D.azote = (P) => {
    const x0 = 44, y0 = 42, e = 16;
    for (let i = 0; i < 100; i++) {
      const c = i < 78 ? "bleu" : i < 99 ? "rose" : "gris";
      P.etape(i === 99 ? "carillon" : i < 78 ? "tic" : "goutte");
      P.bille(x0 + (i % 10) * e, y0 + Math.floor(i / 10) * e, 5.4, c, 0);
    }
    P.texte(292, 96, "78 % azote", { c: "bleu", police: "sans", gras: true, taille: 16 });
    P.texte(292, 150, "21 % oxygène", { c: "rose", police: "sans", gras: true, taille: 16 });
  };

  const AMSUD = [[150, 14], [188, 18], [214, 32], [242, 50], [266, 70], [272, 90], [258, 112], [244, 130], [232, 152], [214, 172], [198, 192], [184, 212], [170, 232], [160, 226], [158, 200], [150, 170], [140, 140], [126, 110], [112, 84], [110, 60], [122, 36]];
  const MERIDIEN = 214;
  D.bresil = (P) => {
    P.trace(AMSUD, { ferme: true, pas: 3, r: 0.6, c: "gris" });
    P.etape("tic");
    P.ligne(MERIDIEN, 6, MERIDIEN, 234, { pas: 3.4, r: 1, c: "rose", t0: 0, t1: 0.4 });
    P.etape("souffle");
    P.semer((x, y) => dansPoly(x, y, AMSUD) && x < MERIDIEN - 3, [108, 12, MERIDIEN, 234], { d: 2, r: 0.7, c: "jaune", proba: (x, y) => 0.3 + 0.7 * Math.exp(-distBord(x, y, AMSUD) / 4) });
    P.texte(160, 100, "Espagne", { c: "encre", police: "sans", taille: 15 });
    P.etape("carillon");
    P.semer((x, y) => dansPoly(x, y, AMSUD) && x > MERIDIEN + 3, [MERIDIEN, 12, 274, 234], { d: 1.8, r: 0.75, c: "vert", proba: (x, y) => 0.4 + 0.6 * Math.exp(-distBord(x, y, AMSUD) / 4), t: (x) => (0.4 * (x - MERIDIEN)) / 60 });
    P.texte(300, 140, "Portugal", { c: "vert", police: "sans", gras: true, taille: 16 });
  };

  D.girafe = (P) => {
    P.ligne(40, 204, 320, 204, { pas: 3.6, r: 0.55, c: "pale" });
    for (let k = 0; k < 7; k++) {
      const y = 186 - k * 24, x = 250 + (186 - y) * 0.16;
      P.etape("goutte");
      P.semer((px, py) => ((px - x) / 9) ** 2 + ((py - y) / 11.5) ** 2 < 1, [x - 10, y - 12, x + 10, y + 12], { d: 1.35, r: 0.65, c: "orange", proba: (px, py) => 0.3 + 0.7 * borne(((px - x) / 9) ** 2 + ((py - y) / 11.5) ** 2) });
    }
    P.semer((x, y) => ((x - 286) / 22) ** 2 + ((y - 20) / 11) ** 2 < 1, [262, 8, 310, 32], { d: 1.4, r: 0.65, c: "orange", proba: () => 0.7 });
    P.texte(258, 222, "girafe : 7", { c: "orange", police: "sans", gras: true, taille: 15 });
    P.cercle(110, 132, 18, { pas: 3, r: 0.7, c: "pale" });
    for (let k = 0; k < 7; k++) {
      P.etape(k === 6 ? "carillon" : "tic");
      P.semer((x, y) => ((x - 110) / 5) ** 2 + ((y - (192 - k * 6.5)) / 2.8) ** 2 < 1, [104, 186 - k * 6.5, 116, 196 - k * 6.5], { d: 1, r: 0.55, c: "rose" });
    }
    P.texte(110, 222, "humain : 7", { c: "rose", police: "sans", gras: true, taille: 15 });
  };

  const ZEROS = [96, 136, 176, 238, 278, 318];
  D.million = (P) => {
    P.semer((x, y) => x > 40 && x < 52 && y > 92 && y < 152, [40, 92, 52, 152], { d: 1.4, r: 0.7, c: "encre" });
    P.ligne(30, 104, 44, 94, { pas: 2.2, r: 0.75, c: "encre" });
    ZEROS.forEach((x, k) => {
      P.etape(k === 5 ? "carillon" : "goutte");
      P.semer((px, py) => { const q = ((px - x) / 15) ** 2 + ((py - 122) / 28) ** 2; return q < 1 && q > 0.42; }, [x - 16, 92, x + 16, 152], {
        d: 1.3, r: 0.65, c: k < 3 ? "rose" : "bleu", t: (px, py) => (0.2 * (Math.atan2(py - 122, px - x) + Math.PI)) / (2 * Math.PI),
      });
    });
    P.texte(136, 182, "mille", { c: "rose", police: "sans", gras: true, taille: 15 });
    P.texte(278, 182, "× mille", { c: "bleu", police: "sans", gras: true, taille: 15 });
  };

  D.proche = (P) => {
    P.etape("souffle");
    P.semer((x, y) => dist(x, y, 20, 120) < 74, [0, 46, 94, 194], {
      d: 1.8, r: (x, y) => 0.95 - (0.4 * dist(x, y, 20, 120)) / 74,
      c: (x, y) => (P.rng() < Math.pow(dist(x, y, 20, 120) / 74, 1.4) ? "orange" : "jaune"),
      proba: (x, y) => 1 - 0.45 * Math.pow(dist(x, y, 20, 120) / 74, 2), t: (x, y) => (0.4 * dist(x, y, 20, 120)) / 74,
    });
    P.texte(40, 214, "Soleil", { c: "encre", police: "sans", gras: true, taille: 16 });
    P.etape("goutte");
    P.bille(122, 120, 6, "bleu", 0);
    P.texte(122, 144, "Terre", { c: "gris", police: "sans", taille: 13 });
    P.etape("tic");
    P.ligne(134, 120, 318, 120, { pas: 5, r: 0.7, c: "pale", t0: 0, t1: 0.5 });
    P.etape("carillon");
    P.bille(328, 120, 3.4, "rouge", 0);
    P.texte(328, 98, "Proxima", { aligne: "right", c: "rouge", police: "sans", gras: true, taille: 15 });
  };

  const AILE = [[166, 96], [128, 70], [88, 62], [48, 76], [22, 100], [42, 108], [56, 102], [64, 124], [84, 112], [100, 134], [116, 118], [134, 138], [166, 124]];
  D.chauve = (P) => {
    P.etape("souffle");
    P.semer((x, y) => ((x - 180) / 14) ** 2 + ((y - 114) / 26) ** 2 < 1 || dist(x, y, 180, 82) < 12 || dansPoly(x, y, [[170, 76], [166, 58], [178, 72]]) || dansPoly(x, y, [[190, 76], [194, 58], [182, 72]]), [164, 56, 196, 142], { d: 1.3, r: 0.7, c: "encre", proba: () => 0.85 });
    [1, -1].forEach((s) => {
      const pts = AILE.map(([x, y]) => [180 + s * (x - 180), y]);
      P.etape("souffle");
      aplat(P, pts, "violet", { fond: 0.3, bord: 3, d: 1.6, t: (x) => (0.4 * Math.abs(x - 180)) / 160 });
      [[22, 100], [64, 124], [100, 134]].forEach(([x, y]) => P.trace([[180 + s * 14, 96], [180 + s * 52, 70], [180 + s * (x - 180), y]], { pas: 2.6, r: 0.6, c: "encre", t0: 0.1, t1: 0.3 }));
    });
    P.etape("carillon");
    P.texte(180, 196, "une souris ailée", { c: "encre", police: "sans", gras: true, taille: 16 });
  };

  const fond = (x) => (Math.abs(x - 180) < 45 ? 230 : Math.abs(x - 180) > 110 ? 84 : 230 - ((Math.abs(x - 180) - 45) / 65) * 146);
  D.mariannes = (P) => {
    P.ligne(10, 30, 350, 30, { pas: 3, r: 0.9, c: "bleu" });
    P.etape("souffle");
    P.semer((x, y) => y > 32 && y < fond(x) - 1, [10, 32, 350, 232], { d: 2.2, r: 0.7, c: "bleu", proba: (x, y) => 0.1 + 0.55 * ((y - 32) / 200) ** 1.4, t: (x, y) => (0.6 * (y - 32)) / 200 });
    P.etape("souffle");
    P.semer((x, y) => y >= fond(x), [10, 80, 350, 240], { d: 1.8, r: 0.7, c: "gris", proba: (x, y) => 0.4 + 0.6 * Math.exp(-(y - fond(x)) / 6) });
    P.etape("carillon");
    const tri = [[180, 69], [222, 230], [138, 230]];
    P.semer((x, y) => dansPoly(x, y, tri), boite(tri), { d: 1.5, r: 0.7, c: (x, y) => (y < 90 ? "pale" : "encre"), proba: (x, y) => 0.3 + 0.7 * Math.exp(-distBord(x, y, tri) / 3), t: (x, y) => (0.4 * (y - 69)) / 161 });
    P.texte(232, 82, "Everest", { aligne: "left", c: "encre", police: "sans", gras: true, taille: 15 });
    P.ligne(332, 32, 332, 228, { pas: 3, r: 0.8, c: "rose" });
    P.texte(324, 130, "11 km", { aligne: "right", c: "rose", police: "sans", gras: true, taille: 16 });
  };

  /* ---------------- Ce qui les fait vivre ---------------- */
  const proche = (x, y, cs) => { let k = 0, m = Infinity; cs.forEach(([a, b], i) => { const d = (x - a) ** 2 + (y - b) ** 2; if (d < m) { m = d; k = i; } }); return k; };
  const lueur = (p, cx, cy, t, v = 0.22, ampl = 0.7) => { const a = Math.atan2(p.y - cy, p.x - cx) / (2 * Math.PI) + 0.5; let u = (a - t * v) % 1; if (u < 0) u += 1; return 1 + ampl * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.003); };
  const tourne = (p, cx, cy, a) => { const dx = p.x - cx, dy = p.y - cy, c = Math.cos(a), s = Math.sin(a); return [dx * c - dy * s - dx, dx * s + dy * c - dy]; };
  const V = {
    araignee(p, i, t) {
      const fil = p.y < 88 && Math.abs(p.x - 180) < 2;
      const b = 4 * Math.sin(t * 1.3);
      if (fil) return [0, (b * p.y) / 88, 1, 1];
      const loin = borne((Math.abs(p.x - 180) - 18) / 60);
      return [0.9 * loin * Math.sin(t * 6 + (p.x < 180 ? 0 : 1.6) + p.y * 0.06), b + 1.2 * loin * Math.cos(t * 6 + p.y * 0.05), 1, 1];
    },
    ebullition(p, i, t) {
      if (p.c === "indigo") { const k = proche(p.x, p.y, BULLES.map(([x]) => [x, 190])); const course = ((t * 0.55 + BULLES[k][1]) % 1) * 62; return [1.2 * Math.sin(t * 4 + k), -course, 1 - 0.3 * (course / 62), 1 - borne((course - 50) / 12)]; }
      if (p.c === "rose" && p.y < 186) return [0, ((190 - p.y) / 128) * 2.5 * Math.sin(t * 1.4), 1, 1];
      if (p.c === "bleu" && p.y < 140) return [0, 0.9 * Math.sin(t * 3 + p.x * 0.1), 1, 1];
      return [0, 0, 1, 1];
    },
    lune(p, i, t) { if (p.c === "bleu") return [0, 0, 1, 1]; return [0, 0, dist(p.x, p.y, 180, 120) > 60 ? lueur(p, 180, 120, t, 0.12, 0.5) : 1, 1]; },
    peau(p, i, t) { if (p.x > 200) return [0, 0, 1 + 0.15 * Math.sin(t * 2 + i), 1]; const s = 0.025 * Math.sin(t * 1.6); return [(p.x - 110) * s, (p.y - 130) * s, 1, 1]; },
    stop(p, i, t) { return [0, 0, lueur(p, 180, 120, t), 1]; },
    baleine(p, i, t) {
      if (p.c === "indigo") { const u = (t * 0.7) % 1; return [0, -10 * u, 1, 1 - u]; }
      if (p.y < 140) return [0, 2.4 * Math.sin(t * 1.1 + p.x * 0.014), 1, 1];
      return [0, 0, 1, 1];
    },
    secondes(p, i, t) {
      const rang = Math.round((p.y - 20) / 3.4), col = Math.round((p.x - 34) / 3.4);
      const r = Math.floor(t * 2) % 60, s = Math.floor(t * 30) % 60;
      return [0, 0, rang === r ? (col === s ? 2.6 : 1.7) : 1, 1];
    },
    eau(p, i, t) {
      if (dist(p.x, p.y, ...HG) < 26) return [...tourne(p, O[0], O[1], 0.07 * Math.sin(t * 3)), 1, 1];
      if (dist(p.x, p.y, ...HD) < 26) return [...tourne(p, O[0], O[1], -0.07 * Math.sin(t * 3)), 1, 1];
      return [0, 0, 1, 1];
    },
    piano(p, i, t) { const u = p.x - (((t * 110) % 420) - 30); const g = Math.exp(-(u * u) / 90); return [0, p.y > 66 ? 1.6 * g : 0, 1 + 0.4 * g, 1]; },
    europe(p, i, t) {
      if (p.c !== "jaune") return [0, 0, 1, 1];
      const k = Math.round(((Math.atan2(p.y - 120, p.x - 180) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 6)) % 12;
      return [0, 0, k === Math.floor(t * 1.5) % 12 ? 1.7 : 1, 1];
    },
    ottawa(p, i, t) {
      if (p.c === "rose") return [2.4 * Math.sin(t * 0.7), 1.4 * Math.cos(t * 0.9), 1, 1];
      if (p.c === "bleu") return [-2.4 * Math.sin(t * 0.7 + 1), -1.4 * Math.cos(t * 0.8), 1, 1];
      if (p.c === "encre") return [0, 0, 1 + 0.2 * Math.sin(t * 3.2), 1];
      return [0, 0, 1, 0.5 + 0.5 * Math.abs(Math.sin(t * 2 - p.x * 0.05))];
    },
    lune1969(p, i, t) { return [0, 0, 1, 1]; },
    femur(p, i, t) { if (p.c !== "rose") return [0, 0, 1, 1]; return [0, 0, 1 + 0.3 * Math.max(0, Math.sin(t * 2.2 - p.x * 0.03)) ** 3, 1]; },
    mercure(p, i, t) {
      if (p.y > 192) return [0, 0, 1, 1];
      const k = proche(p.x, p.y, GOUTTES), [cx, cy, R] = GOUTTES[k];
      const sx = 1 + 0.07 * Math.sin(t * 3.2 + k * 1.3), bas = cy + R;
      const roule = k ? 5 * Math.sin(t * 0.9 + k * 2) : 0;
      return [(p.x - cx) * (sx - 1) + roule, (p.y - bas) * (1 / sx - 1), 1, 1];
    },
    rugby(p, i, t) {
      if (p.c === "rose") return [1.6 * Math.sin(t * 2.2), 0, 1, 1];
      if (p.c === "bleu") return [3 * Math.sin(t * 1.6 - p.y * 0.04), 0, 1, 1];
      return [0, 0, 1, 1];
    },
    saturne(p, i, t) {
      const q = dansAnneau(p.x, p.y);
      if (q.dans) { const a = Math.atan2(q.v, q.u) / (2 * Math.PI) + 0.5; let u = (a - t * 0.18) % 1; if (u < 0) u += 1; return [0, 0, 1 + 0.6 * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.004), 1]; }
      return [0, 0, 1, 1];
    },
    groenland(p, i, t) {
      if (p.c !== "rose") return [0, 0, 1, 1];
      const k = proche(p.x, p.y, HEXAS);
      return [...tourne(p, HEXAS[k][0], HEXAS[k][1], 0.22 * Math.sin(t * 1.1 + k * 1.7)), 1, 1];
    },
    de(p, i, t) {
      const k = p.x < 180 ? 0 : 1;
      if (Math.abs(p.x - 180) < 20) return [0, 0, 1, 1];
      return [...tourne(p, FACES[k][0], FACES[k][1], 0.06 * Math.sin(t * 2.2 + k * 2)), 1, 1];
    },
    azote(p, i, t) {
      const ix = Math.round((p.x - 44) / 16), iy = Math.round((p.y - 42) / 16), n = iy * 10 + ix;
      return [1.8 * Math.sin(t * 1.3 + n * 2.1), 1.8 * Math.cos(t * 1.1 + n * 1.7), 1, 1];
    },
    bresil(p, i, t) { if (p.c !== "rose") return [0, 0, 1, 1]; const y0 = ((t * 70) % 260) - 10; return [0, 0, 1 + 1.1 * Math.exp(-((p.y - y0) ** 2) / 120), 1]; },
    girafe(p, i, t) { if (p.x < 200 || p.y > 200) return [0, 0, 1, 1]; return [((200 - p.y) / 190) * 6 * Math.sin(t * 1.1), 0, 1, 1]; },
    million(p, i, t) { if (p.x < 80 || p.y > 160) return [0, 0, 1, 1]; const k = proche(p.x, 122, ZEROS.map((x) => [x, 122])); return [0, 0, lueur(p, ZEROS[k], 122, t + k * 0.6, 0.5, 0.8), 1]; },
    proche(p, i, t) {
      if (p.x < 100) return [0, 0, 1 + 0.2 * Math.sin(t * 2.2 - dist(p.x, p.y, 20, 120) / 9), 1];
      if (p.c === "rouge") return [0, 0, 1 + 0.6 * Math.max(0, Math.sin(t * 4)), 1];
      return [0, 0, 1, 1];
    },
    chauve(p, i, t) {
      const b = 2 * Math.sin(t * 5 + 1);
      const ecart = Math.abs(p.x - 180) - 16;
      return [0, b + (ecart > 0 ? -Math.sin(t * 5) * ecart * 0.22 : 0), 1, 1];
    },
    mariannes(p, i, t) { if (p.y < 40) return [0, 1.6 * Math.sin(t * 2 + p.x * 0.08), 1, 1]; if (p.c === "bleu") return [0.8 * Math.sin(t * 0.8 + p.y * 0.05), 0, 1, 1]; return [0, 0, 1, 1]; },
  };
  // Les textes qui bougent : [dx, dy, échelle x, échelle y, rotation].
  const VT = {
    lune1969(tx, t) { if (tx.s === "6") return [0, 0, 1, 1, t * 1.1]; if (tx.s === "9") return [0, 0, 1, 1, -t * 1.1]; return [0, 0, 1, 1, 0]; },
    stop(tx, t) { const s = 1 + 0.04 * Math.sin(t * 2.4); return [0, 0, s, s, 0]; },
    eau(tx, t) {
      if (tx.s !== "H") return [0, 0, 1, 1, 0];
      const H = tx.x < 180 ? HG : HD, a = (tx.x < 180 ? 0.07 : -0.07) * Math.sin(t * 3);
      const [dx, dy] = tourne({ x: H[0], y: H[1] }, O[0], O[1], a);
      return [dx, dy, 1, 1, 0];
    },
    girafe(tx, t) { return [0, 0, 1, 1, 0]; },
  };

  /* ---------------- Les questions ---------------- */
  // [crochets] : le bout de la phrase qui compte. cle : [ce qu'on retient, ce que ça donne].
  const QUESTIONS = [
    { dessin: "araignee", court: "8 pattes", question: "Combien de pattes a une araignée ?", choix: ["6", "8", "10", "12"], bonne: "8",
      info: "Une araignée n'est pas un insecte : les insectes ont six pattes, les araignées en ont huit.",
      cle: ["8", "2 boules"], phrase: "Son corps est fait de [deux boules, comme le chiffre 8]." },
    { dessin: "ebullition", court: "100 °C", question: "À quelle température l'eau bout-elle, au niveau de la mer ?", choix: ["90 °C", "100 °C", "120 °C", "212 °C"], bonne: "100 °C",
      info: "En montagne, elle bout plus tôt : vers 70 °C au sommet de l'Everest. Le 212 de la liste, c'est la même chose en degrés Fahrenheit.",
      cle: ["0 → 100"], phrase: "Celsius a posé [0 à la glace et 100 à l'eau qui bout] : son échelle tient en cent degrés.", aVerifier: "l'eau bout vers 70 °C au sommet de l'Everest" },
    { dessin: "lune", court: "1 mois", question: "Combien de temps met la Lune pour faire le tour de la Terre ?", choix: ["Un jour", "Une semaine", "Environ un mois", "Un an"], bonne: "Environ un mois",
      info: "Il lui faut 27 jours pour un tour, et 29 jours et demi pour revenir à la même phase.",
      cle: ["MOON", "MONTH"], phrase: "En anglais, [moon et month] ont la même racine : le mois est né de la Lune." },
    { dessin: "peau", court: "La peau", question: "Quel est le plus grand organe du corps humain ?", choix: ["Le foie", "Les poumons", "La peau", "L'intestin"], bonne: "La peau",
      info: "Étalée, la peau d'un adulte couvre près de 2 m², à peu près la surface d'une porte.",
      cle: ["dehors"], phrase: "Le piège : on le cherche à l'intérieur, alors qu'[il nous enveloppe].", aVerifier: "près de 2 m² de peau chez un adulte" },
    { dessin: "stop", court: "STOP", question: "Combien de côtés a un panneau STOP ?", choix: ["6", "7", "8", "10"], bonne: "8",
      info: "C'est le seul panneau à huit côtés : on le reconnaît même de dos, ou couvert de neige.",
      cle: ["OCTO", "8"], phrase: "[OCTO] veut dire huit, comme les huit bras de l'octopus, la pieuvre." },
    { dessin: "baleine", court: "Baleine bleue", question: "Quel est le plus grand animal du monde ?", choix: ["L'éléphant d'Afrique", "La baleine bleue", "Le requin-baleine", "La girafe"], bonne: "La baleine bleue",
      info: "Elle mesure jusqu'à 30 mètres, la longueur de deux bus et demi.",
      cle: ["30 m", "2,5 bus"], phrase: "[Bleue comme la mer] : le plus grand animal ne vit pas sur la terre ferme." },
    { dessin: "secondes", court: "3 600 s", question: "Combien de secondes compte une heure ?", choix: ["600", "1 000", "3 600", "6 000"], bonne: "3 600",
      info: "On compte le temps en soixante depuis Babylone, parce que 60 se divise par 2, 3, 4, 5 et 6.",
      cle: ["60 × 60", "3 600"], phrase: "[Soixante fois soixante] : une rangée par minute, un point par seconde.", aVerifier: "le compte en soixante vient de Babylone" },
    { dessin: "eau", court: "H₂O", question: "Quelle est la formule chimique de l'eau ?", choix: ["HO₂", "H₂O", "CO₂", "O₂H"], bonne: "H₂O",
      info: "Une molécule d'eau, c'est deux atomes d'hydrogène accrochés à un atome d'oxygène.",
      cle: ["H₂O", "Mickey"], phrase: "La molécule a [une tête de Mickey] : un gros O, et deux petites oreilles H." },
    { dessin: "piano", court: "88 touches", question: "Combien de touches a un piano classique ?", choix: ["66", "76", "88", "96"], bonne: "88",
      info: "Il en a 52 blanches et 36 noires, sur un peu plus de sept octaves.",
      cle: ["88", "2 mains"], phrase: "[Deux 8 côte à côte], comme deux mains posées sur le clavier." },
    { dessin: "europe", court: "12 étoiles", question: "Combien d'étoiles compte le drapeau européen ?", choix: ["12", "15", "25", "27"], bonne: "12",
      info: "Leur nombre ne suit pas les pays membres : douze est un symbole d'unité, et il n'a jamais changé.",
      cle: ["12", "une horloge"], phrase: "Douze étoiles en cercle, [placées comme les heures d'une horloge]." },
    { dessin: "ottawa", court: "Ottawa", question: "Quelle est la capitale du Canada ?", choix: ["Toronto", "Montréal", "Ottawa", "Vancouver"], bonne: "Ottawa",
      info: "En 1857, la reine Victoria l'a choisie entre Toronto, l'anglophone, et Montréal, la francophone.",
      cle: ["comme", "Canberra"], phrase: "[Même truc que Canberra] : la capitale est le compromis, jamais la ville la plus connue.", aVerifier: "choisie par la reine Victoria en 1857" },
    { dessin: "lune1969", court: "1969", question: "En quelle année a-t-on marché sur la Lune pour la première fois ?", choix: ["1961", "1965", "1969", "1972"], bonne: "1969",
      info: "En juillet 1969, la mission Apollo 11 pose Neil Armstrong et Buzz Aldrin sur la Lune.",
      cle: ["69", "culbute"], phrase: "Dans [69, le 6 et le 9 font la culbute], comme un corps en apesanteur." },
    { dessin: "femur", court: "Fémur", question: "Quel est l'os le plus long du corps humain ?", choix: ["L'humérus", "Le tibia", "Le fémur", "La colonne vertébrale"], bonne: "Le fémur",
      info: "Il mesure environ un quart de la taille d'une personne : près de 45 cm pour 1,80 m. La colonne, elle, n'est pas un os mais une pile de vertèbres.",
      cle: ["taille ÷ 4", "fémur"], phrase: "[Un quart de ta taille] : le fémur va de la hanche au genou.", aVerifier: "un quart de la taille, près de 45 cm pour 1,80 m" },
    { dessin: "mercure", court: "Mercure", question: "Quel métal est liquide à température ambiante ?", choix: ["Le plomb", "Le mercure", "L'aluminium", "L'étain"], bonne: "Le mercure",
      info: "Il ne gèle qu'à −39 °C, et on l'a longtemps mis dans les thermomètres.",
      cle: ["Hg", "eau d'argent"], phrase: "Son symbole Hg vient du latin [hydrargyrum, « l'eau d'argent »]." },
    { dessin: "rugby", court: "Rugby à XV", question: "Combien de joueurs compte une équipe de rugby à XV sur le terrain ?", choix: ["11", "13", "15", "16"], bonne: "15",
      info: "Huit avants poussent en mêlée, sept arrières courent derrière.",
      cle: ["XV", "15"], phrase: "Le piège n'en est pas un : [le nombre est dans le nom], en chiffres romains." },
    { dessin: "saturne", court: "Saturne", question: "Quelle planète est célèbre pour ses anneaux ?", choix: ["Jupiter", "Saturne", "Uranus", "Neptune"], bonne: "Saturne",
      info: "Faits de glace et de roche, ses anneaux sont immenses mais souvent épais de quelques dizaines de mètres seulement.",
      cle: ["Saturne", "flotte"], phrase: "Elle est [si légère qu'elle flotterait] dans une baignoire assez grande." },
    { dessin: "groenland", court: "Groenland", question: "Quelle est la plus grande île du monde ?", choix: ["L'Australie", "Madagascar", "Le Groenland", "Bornéo"], bonne: "Le Groenland",
      info: "Le Groenland fait plus de 2 millions de km², quatre fois la France.",
      cle: ["Australie", "continent"], phrase: "Le piège : [l'Australie est un continent], donc pas une île." },
    { dessin: "de", court: "Dé : 5", question: "Sur un dé, quelle face est opposée au 2 ?", choix: ["1", "4", "5", "6"], bonne: "5",
      info: "Le 1 et le 6, le 2 et le 5, le 3 et le 4 se tournent toujours le dos.",
      cle: ["2 + 5", "7"], phrase: "Deux faces opposées font [toujours 7]." },
    { dessin: "azote", court: "Azote", question: "Quel gaz trouve-t-on le plus dans l'air que l'on respire ?", choix: ["L'oxygène", "L'azote", "Le dioxyde de carbone", "L'argon"], bonne: "L'azote",
      info: "L'air contient 78 % d'azote, et seulement 21 % d'oxygène.",
      cle: ["4 sur 5", "azote"], phrase: "Presque [4 bouffées d'air sur 5] sont de l'azote." },
    { dessin: "bresil", court: "Portugais", question: "Quelle langue parle-t-on au Brésil ?", choix: ["L'espagnol", "Le portugais", "Le brésilien", "Le français"], bonne: "Le portugais",
      info: "C'est le seul pays d'Amérique du Sud dont la langue officielle est le portugais.",
      cle: ["1494", "Tordesillas"], phrase: "En 1494, [le traité de Tordesillas] coupe le monde en deux : l'est au Portugal, et le Brésil tombe de ce côté." },
    { dessin: "girafe", court: "7 vertèbres", question: "Combien de vertèbres a le cou d'une girafe ?", choix: ["7", "14", "21", "40"], bonne: "7",
      info: "Autant que le nôtre : chacune des siennes peut mesurer plus de 25 cm.",
      cle: ["7", "comme nous"], phrase: "Girafe ou humain, [presque tous les mammifères ont 7 vertèbres au cou].", aVerifier: "chaque vertèbre du cou peut dépasser 25 cm" },
    { dessin: "million", court: "6 zéros", question: "Combien de zéros compte un million ?", choix: ["5", "6", "7", "9"], bonne: "6",
      info: "Un milliard en a neuf : on ajoute trois zéros à chaque fois.",
      cle: ["000 000", "6"], phrase: "[Deux paquets de trois zéros] : mille, puis mille fois mille." },
    { dessin: "proche", court: "Le Soleil", question: "Quelle est l'étoile la plus proche de la Terre ?", choix: ["Proxima du Centaure", "Sirius", "Le Soleil", "L'étoile polaire"], bonne: "Le Soleil",
      info: "Juste après lui vient Proxima du Centaure, à 4,2 années-lumière.",
      cle: ["Soleil", "étoile"], phrase: "Le piège : [le Soleil est une étoile], et de loin la plus proche." },
    { dessin: "chauve", court: "Chauve-souris", question: "Quel est le seul mammifère capable de vraiment voler ?", choix: ["L'écureuil volant", "La chauve-souris", "Le colugo", "Le pangolin"], bonne: "La chauve-souris",
      info: "L'écureuil volant et le colugo ne font que planer : la chauve-souris, elle, bat des ailes.",
      cle: ["souris", "ailée"], phrase: "Son nom le dit : [une souris avec des ailes], donc un mammifère." },
    { dessin: "mariannes", court: "11 km", question: "Quelle est la profondeur maximale des océans, environ ?", choix: ["4 km", "7 km", "11 km", "20 km"], bonne: "11 km",
      info: "Le point le plus profond est la fosse des Mariannes, dans le Pacifique.",
      cle: ["Everest", "noyé"], phrase: "On [y noierait l'Everest] : son sommet serait encore à 2 km sous l'eau." },
  ];

  return { nom: "lot-01", DESSINS: D, VIES: V, VIES_TEXTE: VT, QUESTIONS };
})());
