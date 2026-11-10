/* Lot 07 — combiens et formes (27 octobre 2026).
   Les questions sont données : copiées exactes. Le travail est le dessin et son animation,
   avec la forme du sujet en priorité : un modèle de vue doit reconnaître le sujet au premier
   coup d'œil (GUIDE.md, sections 9 et 10). */
LOTS.push((() => {
  const { dist, borne, poly, rect, boite, aplat, forme, sphere, anneau, etoile, bords, nuage, barre, proche, tourne, vies, dansPoly, distBord } = Pinceaux;
  const D = {}, V = {}, VT = {};

  /* La fourmi : six pattes, vue de dessus */
  D.fourmi = (P) => {
    const cx = 180, tete = 70, thorax = 118;
    P.etape("souffle");
    // Tête (ronde) + deux antennae
    sphere(P, cx, tete, 20, "encre", "encre", { d: 1.4 });
    P.ligne(cx - 12, tete - 14, cx - 22, tete - 34, { pas: 2.6, r: 0.8, c: "encre" });
    P.ligne(cx + 12, tete - 14, cx + 22, tete - 34, { pas: 2.6, r: 0.8, c: "encre" });
    // Thorax (plus petit)
    sphere(P, cx, thorax, 14, "encre", "encre", { d: 1.3 });
    // Abdomen (gros oval)
    sphere(P, cx, 168, 26, "encre", "encre", { d: 1.5 });
    // Les 6 pattes : attaches au thorax, 3 de chaque côté, coudées, en avant/côté/arrière
    const att = [[-30, -8], [-34, 4], [-26, 16], [30, -8], [34, 4], [26, 16]];
    const coute = [[-52, -24], [-60, 14], [-40, 40], [52, -24], [60, 14], [40, 40]];
    att.forEach(([dx, dy], k) => {
      P.etape("goutte");
      const x1 = cx + dx, y1 = thorax + dy;
      const x2 = x1 + coute[k][0], y2 = y1 + coute[k][1];
      P.trace([[x1, y1], [x2, y2]], { pas: 2.4, r: 0.9, c: "encre", t0: 0, t1: 0.16 });
    });
    P.etape("carillon");
    P.texte(cx, 218, "6 pattes", { police: "titre", taille: 26, c: "rose" });
  };
  V.fourmi = (p, i, t) => {
    // Les pattes paddlent : rotation autour de leur point d'attache, décalée selon la patte
    const x = p.x - 180, y = p.y - 118;
    const dansPatte = Math.abs(x) > 18 || (Math.abs(y) < 6 && Math.abs(x) > 10);
    if (dansPatte && p.c === "encre" && p.y > 96 && p.y < 160) {
      const k = proche(p.x, p.y, [[150, 110], [158, 122], [146, 134], [210, 110], [222, 122], [214, 134]]);
      const phase = k * 1.1;
      const a = 0.12 * Math.sin(t * 4 + phase);
      return [x * (Math.cos(a) - 1) - y * Math.sin(a), x * Math.sin(a) + y * (Math.cos(a) - 1), 1, 1];
    }
    return [0, 0, 1, 1];
  };

  /* Le flocon : six branches */
  D.flocon = (P) => {
    const cx = 180, cy = 120;
    P.etape("souffle");
    // Petit hexagone au centre
    const cen = poly(6, cx, cy, 10, 0);
    aplat(P, cen, "bleu", { fond: 0.3, bord: 2, d: 1.2 });
    // Les 6 branches, une par étape, toutes les 60°
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + k * (Math.PI / 3);
      P.etape(k === 5 ? "carillon" : "goutte");
      const fin = [cx + 72 * Math.cos(a), cy + 72 * Math.sin(a)];
      P.ligne(cx + 22 * Math.cos(a), cy + 22 * Math.sin(a), fin[0], fin[1], { pas: 2.6, r: 0.9, c: "bleu", t0: 0, t1: 0.2 });
      // Deux-trois paires de petites fourches en V
      const m = [cx + 42 * Math.cos(a), cy + 42 * Math.sin(a)];
      const d1 = a + Math.PI / 2, d2 = a - Math.PI / 2;
      P.ligne(m[0] + Math.cos(d1) * 12, m[1] + Math.sin(d1) * 12, m[0] + Math.cos(a) * 6 + Math.cos(d1) * 12, m[1] + Math.sin(a) * 6 + Math.sin(d1) * 12, { pas: 2.2, r: 0.7, c: "bleu" });
      P.ligne(m[0] + Math.cos(d2) * 12, m[1] + Math.sin(d2) * 12, m[0] + Math.cos(a) * 6 + Math.cos(d2) * 12, m[1] + Math.sin(a) * 6 + Math.sin(d2) * 12, { pas: 2.2, r: 0.7, c: "bleu" });
      const n = [cx + 58 * Math.cos(a), cy + 58 * Math.sin(a)];
      P.ligne(n[0] + Math.cos(d1) * 8, n[1] + Math.sin(d1) * 8, n[0] + Math.cos(a) * 4 + Math.cos(d1) * 8, n[1] + Math.sin(a) * 4 + Math.sin(d1) * 8, { pas: 2, r: 0.6, c: "bleu" });
      P.ligne(n[0] + Math.cos(d2) * 8, n[1] + Math.sin(d2) * 8, n[0] + Math.cos(a) * 4 + Math.cos(d2) * 8, n[1] + Math.sin(a) * 4 + Math.sin(d2) * 8, { pas: 2, r: 0.6, c: "bleu" });
    }
  };
  V.flocon = vies.selon([(p) => dist(p.x, p.y, 180, 120) < 12, (p, i, t) => [0, 0, 1 + 0.4 * Math.max(0, Math.sin(t * 3 - dist(p.x, p.y, 180, 120) * 0.05)), 1]], [(p) => p.c === "bleu", vies.tourne(180, 120, { v: 0.08 })]);

  /* Le trèfle à quatre feuilles */
  D.trefle = (P) => {
    const cx = 180, cy = 128;
    // La tige (décor, courbe, en bas)
    P.etape("souffle");
    P.ligne(cx, 210, cx, cy + 30, { pas: 2.8, r: 0.8, c: "vert", t0: 0, t1: 0.2 });
    // Les 4 feuilles, une par étape, forme en cœur, pointe vers le centre, à 45/135/225/315°
    const angles = [-Math.PI / 4, -3 * Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4];
    const R = 46, w = 34, h = 40;
    angles.forEach((a, k) => {
      P.etape(k === 3 ? "carillon" : "goutte");
      const hx = cx + Math.cos(a) * R, hy = cy + Math.sin(a) * R;
      // Cœur : deux demi-cercs + pointe. On tourne la forme par a.
      const dansCoeur = (x, y) => {
        const dx = x - cx, dy = y - cy;
        const rot = a, c = Math.cos(-rot), s = Math.sin(-rot);
        const u = dx * c - dy * s, v = dx * s + dy * c;
        // pointe vers le centre : le cœur pointe vers (cx,cy)
        const px = -Math.cos(a) * 30, py = -Math.sin(a) * 30;
        // dans le corps : deux boules en haut, pointe en bas selon a
        const d1 = dist(x, y, hx + px * 0.5 - Math.sin(a) * 14, hy + py * 0.5 + Math.cos(a) * 14);
        const d2 = dist(x, y, hx + px * 0.5 + Math.sin(a) * 14, hy + py * 0.5 - Math.cos(a) * 14);
        const pointe = dist(x, y, cx, cy) < 26 && (dist(x, y, hx, hy) > 24 || Math.abs((x - hx) * Math.cos(a) + (y - hy) * Math.sin(a)) < 6);
        return (d1 < 15 || d2 < 15) && !pointe;
      };
      const e = 2.4;
      P.semer(dansCoeur, [cx - 60, cy - 60, cx + 60, cy + 60], {
        d: 1.3, r: 0.7, c: "vert",
        proba: (x, y) => (!dansCoeur(x + e, y) || !dansCoeur(x - e, y) || !dansCoeur(x, y + e) || !dansCoeur(x, y - e) ? 1 : 0.28),
        t: (x, y) => 0.3 * dist(x, y, cx, cy) / 90,
      });
      // Veine plus claire au centre de la feuille
      const hx2 = cx + Math.cos(a) * (R + 20), hy2 = cy + Math.sin(a) * (R + 20);
      P.ligne(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, hx2, hy2, { pas: 2.6, r: 0.6, c: "pale" });
    });
  };
  V.trefle = vies.balance(180, 210, { ampl: 0.06, v: 1.1 });

  /* Le dé déplié : 21 points */
  D.patron = (P) => {
    // Les 6 faces en croix : 3 en colonne, 2 de chaque côté du milieu.
    const s = 44, r = 11;
    const C = [[128, 66], [232, 66], [128, 128], [232, 128], [128, 190], [232, 190]];
    const carre = (x, y) => { const pts = []; for (let k = 0; k < 4; k++) { const ccx = x + (k === 0 || k === 3 ? s - r : -(s - r)), ccy = y + (k < 2 ? s - r : -(s - r)); for (let j = 0; j <= 6; j++) { const aa = (k * Math.PI) / 2 + (j * Math.PI) / 12; pts.push([ccx + r * Math.cos(aa), ccy + r * Math.sin(aa)]); } } return pts; };
    P.etape("souffle");
    P.trace(carre(C[0][0], C[0][1]), { ferme: true, pas: 2.6, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
    P.trace(carre(C[1][0], C[1][1]), { ferme: true, pas: 2.6, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
    P.trace(carre(C[2][0], C[2][1]), { ferme: true, pas: 2.6, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
    P.trace(carre(C[3][0], C[3][1]), { ferme: true, pas: 2.6, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
    P.trace(carre(C[4][0], C[4][1]), { ferme: true, pas: 2.6, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
    P.trace(carre(C[5][0], C[5][1]), { ferme: true, pas: 2.6, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
    // Les 20 premiers points en « tic » (une seule série), le 21e en « carillon » à la fin.
    const pips = (cx, cy, n) => {
      const pts = {
        1: [[0, 0]],
        2: [[-12, -12], [12, 12]],
        3: [[-12, -12], [0, 0], [12, 12]],
        4: [[-12, -12], [12, -12], [-12, 12], [12, 12]],
        5: [[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]],
        6: [[-12, -15], [-12, 0], [-12, 15], [12, -15], [12, 0], [12, 15]],
      };
      return pts[n].map(([dx, dy]) => [cx + dx, cy + dy]);
    };
    const faces = [[C[0][0], C[0][1], 1], [C[1][0], C[1][1], 2], [C[2][0], C[2][1], 3], [C[3][0], C[3][1], 4], [C[4][0], C[4][1], 5], [C[5][0], C[5][1], 6]];
    // Un point par étape en « tic » : 20 étapes, puis le 21e point en « carillon ».
    // La série compte les étapes : 20 tic + 1 carillon = 21 éléments.
    let count = 0;
    const all = [];
    for (const [cx, cy, n] of faces) {
      for (const [px, py] of pips(cx, cy, n)) all.push([px, py]);
    }
    for (let j = 0; j < all.length; j++) {
      P.etape(j === all.length - 1 ? "carillon" : "tic");
      P.point(all[j][0], all[j][1], 3.2, "encre", j * 0.02);
    }
  };
  V.patron = vies.tour([[128, 66], [232, 66], [128, 128], [232, 128], [128, 190], [232, 190]], { filtre: (p) => p.c === "encre", v: 2.5, ampl: 1.3 });

  /* Les alvéoles : hexagones */
  D.alveoles = (P) => {
    const cx = 180, cy = 120, R = 40;
    const hexa = (hx, hy) => poly(6, hx, hy, R, 0);
    const centre = [cx, cy];
    const autour = [];
    for (let k = 0; k < 6; k++) { const a = k * (Math.PI / 3); autour.push([cx + R * Math.sqrt(3) * Math.cos(a), cy + R * Math.sqrt(3) * Math.sin(a)]); }
    P.etape("goutte");
    const dessineHex = (hx, hy) => {
      const pts = hexa(hx, hy);
      P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 1.3, r: 0.7, c: "orange", proba: (x, y) => 0.25 + 0.75 * Math.exp(-distBord(x, y, pts) / 3) });
      P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 2.2, r: 0.6, c: "jaune", proba: (x, y) => 0.35 + 0.4 * Math.exp(-distBord(x, y, pts) / 8), t: (x, y) => 0.3 * dist(x, y, hx, hy) / (R * 1.5) });
    };
    const ordre = [...autour, centre];
    ordre.forEach(([hx, hy], k) => {
      if (k === ordre.length - 1) P.etape("carillon");
      else P.etape("goutte");
      dessineHex(hx, hy);
    });
  };
  V.alveoles = (p, i, t) => {
    const cx = 180, cy = 120, R = 40;
    const centre = [cx, cy];
    const autour = [];
    for (let k = 0; k < 6; k++) { const a = k * (Math.PI / 3); autour.push([cx + R * Math.sqrt(3) * Math.cos(a), cy + R * Math.sqrt(3) * Math.sin(a)]); }
    const k = proche(p.x, p.y, [centre, ...autour]);
    const [hx, hy] = k === 0 ? centre : autour[k - 1];
    if (p.c === "jaune") return [0, 0, 1 + 0.5 * Math.max(0, Math.sin(t * 3.5 - dist(p.x, p.y, hx, hy) * 0.04)), 1];
    return [0, 0, 1, 1];
  };

  /* ---------------- Les questions ---------------- */
  const QUESTIONS = [
    { dessin: "fourmi", sujet: "une fourmi vue de dessus", compte: 6, court: "6 pattes", question: "Combien de pattes a un insecte ?", choix: ["4", "6", "8", "10"], bonne: "6",
      info: "Leur corps a trois parties : la tête, le thorax, où s'accrochet les pattes, et l'abdomen.",
      cle: ["3 × 2", "6"], phrase: "[Une paire de pattes par segment du thorax], et il en a trois.", aVerifier: "rien" },
    { dessin: "flocon", sujet: "un flocon de neige", compte: 6, court: "6 branches", question: "Combien de branches a un flocon de neige ?", choix: ["4", "5", "6", "8"], bonne: "6",
      info: "En gelant, les molécules d'eau se rangent en hexagones, et chaque flocon en garde la forme.",
      cle: ["6", "hexagone"], phrase: "[Six branches, comme l'hexagone] des molécules d'eau gelées.", aVerifier: "rien" },
    { dessin: "trefle", sujet: "un trèfle à quatre feuilles", compte: 4, court: "4 feuilles", question: "Combien de feuilles a le trèfle porte-bonheur ?", choix: ["3", "4", "5", "7"], bonne: "4",
      info: "Le trèfle ordinaire n'en a que trois : celui à quatre feuilles est une rareté.",
      cle: ["3 + 1", "4"], phrase: "Le trèfle ordinaire en a trois : [la quatrième, c'est la chance].", aVerifier: "rien" },
    { dessin: "patron", sujet: "un dé déplié en croix, avec ses points", compte: 21, court: "21 points", question: "Combien de points compte un dé, toutes faces comprises ?", choix: ["18", "21", "24", "36"], bonne: "21",
      info: "1 + 2 + 3 + 4 + 5 + 6 = 21.",
      cle: ["3 × 7", "21"], phrase: "[Les faces opposées font toujours 7], et il y en a trois paires : 3 × 7 = 21.", aVerifier: "rien" },
    { dessin: "alveoles", sujet: "des alvéoles de ruche, en nid d'abeille", compte: 7, court: "Hexagones", question: "Quelle forme ont les alvéoles d'une ruche ?", choix: ["Des carrés", "Des ronds", "Des hexagones", "Des triangles"], bonne: "Des hexagones",
      info: "C'est la forme qui remplit tout l'espace avec le moins de cire.",
      cle: ["6 côtés", "sans vide"], phrase: "[Six côtés, aucun vide] : la meilleure façon de ranger sans perdre de place.", aVerifier: "rien" },
  ];

  return { nom: "lot-07", DESSINS: D, VIES: V, VIES_TEXTE: VT, QUESTIONS };
})());
