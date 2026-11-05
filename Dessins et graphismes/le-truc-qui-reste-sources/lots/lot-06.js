/* Lot 06 — dessins au pointillé, 27 octobre 2026.
   Les questions viennent de fiches/lot-06.md (vérifiées) : copiées exactes, le travail
   ne porte que sur le dessin et son animation. Six cordes, huit trous d'une flûte à bec,
   quatorze phalanges, trois filaments de safran, quatre cabosses collées au tronc. */
LOTS.push((() => {
  const { dansPoly, distBord, poly, boite, sphere, anneau, bords, nuage, barre, tourne: tourne_, vies, dansPoly: dansPoly2 } = Pinceaux;
  const dist = (x, y, a, b) => Math.hypot(x - a, y - b);
  const borne = (u) => Math.max(0, Math.min(1, u));
  const forme = (P, dedans, bte, c, o = {}) => {
    const e = o.e ?? 2.4;
    P.semer(dedans, bte, { d: 1.5, r: 0.7, c, ...o, proba: (x, y) => (!dedans(x + e, y) || !dedans(x - e, y) || !dedans(x, y + e) || !dedans(x, y - e) ? 1 : (o.fond ?? 0.3)) });
  };
  const tourne = (p, cx, cy, a) => { const dx = p.x - cx, dy = p.y - cy, c = Math.cos(a), s = Math.sin(a); return [dx * c - dy * s - dx, dx * s + dy * c - dy]; };
  const proche = (x, y, cs) => { let k = 0, m = Infinity; cs.forEach(([a, b], i) => { const d = (x - a) ** 2 + (y - b) ** 2; if (d < m) { m = d; k = i; } }); return k; };
  // Un pouce de deux phalanges, quatre doigts de trois : x du centre, bas, hauteur, demi-largeur.
  const DOIGTS = [[150, 120, 56, 4], [176, 94, 80, 4], [202, 88, 104, 4], [228, 96, 92, 4], [252, 116, 64, 4]];
  const CACAO = [[150, 70], [212, 120], [148, 170], [214, 190]];
  const DEVANT = [46, 66, 86, 106, 126, 146, 166];
  const D = {}, V = {}, VT = {};

  /* 1. La guitare : corps vu de face, six cordes qui vibrent */
  D.guitare = (P) => {
    const corps = (x, y) => {
      const bas = (x - 180) ** 2 / 70 ** 2 + (y - 150) ** 2 / 54 ** 2;
      const haut = (x - 180) ** 2 / 64 ** 2 + (y - 96) ** 2 / 46 ** 2;
      return bas < 1 || haut < 1;
    };
    P.etape("souffle");
    forme(P, corps, [116, 54, 244, 204], "orange", { fond: 0.3, c: (x, y) => (P.rng() < 0.22 ? "rouge" : "orange") });
    P.cercle(180, 118, 16, { pas: 2.4, r: 0.7, c: "encre" });
    P.ligne(180, 54, 180, 204, { pas: 3, r: 0.55, c: "pale" });
    const cordes = [166, 171, 176, 183, 188, 193];
    cordes.forEach((x, k) => {
      P.etape(k === 5 ? "carillon" : "goutte");
      P.ligne(x, 58, x, 198, { pas: 2.6, r: 0.5 + k * 0.08, c: "encre", t0: 0, t1: 0.18 });
    });
    P.texte(300, 118, "6 cordes", { c: "rose", police: "sans", gras: true, taille: 15 });
  };
  V.guitare = (p, i, t) => {
    if (p.c !== "encre") return [0, 0, 1, 1];
    const x = p.x, y = p.y;
    const gauche = 58, droite = 198;
    const u = borne((x - gauche) / (droite - gauche));
    const amp = 2.2 * Math.sin(u * Math.PI);
    return [amp * Math.sin(t * 26 + i * 0.02), 0, 1, 1];
  };

  /* 2. La flûte à bec : huit trous, une respiration descend */
  D.flute8 = (P) => {
    const tube = (x, y) => Math.abs(x - 180) < 14 && y > 30 && y < 200;
    P.etape("souffle");
    forme(P, tube, [166, 26, 194, 204], "pale", { fond: 0.35 });
    P.trace([[166, 30], [166, 200], [194, 200], [194, 30]], { pas: 2.4, r: 0.7, c: "gris" });
    DEVANT.forEach((y, k) => {
      P.etape("tic");
      P.cercle(180, y, 6, { pas: 2.2, r: 0.7, c: "encre" });
    });
    P.etape("carillon");
    P.semer((x, y) => (x - 204) ** 2 / 7 ** 2 + (y - 106) ** 2 / 8 ** 2 < 1 && (x > 196), [196, 98, 212, 114], { d: 1.3, r: 0.65, c: "rose" });
    P.texte(204, 106, "pouce", { c: "rose", police: "sans", taille: 11 });
  };
  // Retouche de Claude (27/10) : les trois paires étaient dans une seule liste, seule la première marchait.
  V.flute8 = vies.selon(
    [(p) => p.c === "pale", vies.vague({ axe: "y", v: 90, ampl: 0.5, large: 60 })],
    [(p) => p.c === "encre", vies.tour(DEVANT.map((y) => [180, y]), { v: 1.5, ampl: 1.7 })],
    [(p) => p.c === "rose", vies.tour([[204, 106]], { v: 1.5, ampl: 1.7 })],
  );

  /* 3. La main : quatorze phalanges, les doigts plient */
  D.phalanges = (P) => {
    const main = (x, y) => {
      for (const [cx, b, h, l] of DOIGTS) if (x > cx - l && x < cx + l && y > b && y < b + h) return true;
      return (x > 70 && x < 104 && y > 150 && y < 200);
    };
    P.etape("souffle");
    forme(P, main, [64, 60, 296, 214], "pale", { fond: 0.25 });
    let r = 0;
    DOIGTS.forEach(([cx, b, h]) => {
      const n = h === 56 ? 2 : 3;
      for (let k = 0; k < n; k++) {
        r++;
        P.etape(r === 14 ? "carillon" : "tic");
        P.semer((px, py) => Math.abs(px - cx) < 3.2 && py > b + k * 20 && py < b + k * 20 + 18, [cx - 4, b + k * 20, cx + 4, b + k * 20 + 20], { d: 1, r: 0.6, c: r === 14 ? "rose" : "encre" });
      }
    });
  };
  V.phalanges = (p, i, t) => {
    for (let d = 0; d < DOIGTS.length; d++) {
      const [cx, b, h] = DOIGTS[d];
      if (p.x > cx - 5 && p.x < cx + 5 && p.y > b - 2 && p.y < b + h) {
        const n = h === 56 ? 3 : h === 80 ? 3 : h === 104 ? 3 : 2;
        for (let k = 0; k < n; k++) {
          const y0 = b + k * 20;
          if (p.y > y0 && p.y < y0 + 20) {
            const a = 0.03 * Math.sin(t * 2 + d * 0.5) * ((p.y - y0) / 20);
            return [...tourne(p, cx, b, a), 1, 1];
          }
        }
      }
    }
    return [0, 0, 1, 1];
  };

  /* 4. Le safran : trois filaments, la fleur balance */
  D.safran = (P) => {
    const tige = (x, y) => Math.abs(x - 180) < 2.5 && y > 90;
    P.ligne(180, 210, 180, 120, { pas: 3, r: 0.6, c: "vert" });
    P.semer((x, y) => Math.abs(x - 180) < 2.5 && y > 110, [178, 110, 182, 210], { d: 1.5, r: 0.6, c: "vert" });
    const fleur = (x, y) => {
      const u = (y - 100) / 44;
      if (u < -0.3) return false;
      const larg = 26 + 22 * Math.cos((u + 0.3) * Math.PI * 0.7) ** 2;
      return Math.abs(x - 180) < larg && y < 110;
    };
    P.etape("souffle");
    forme(P, fleur, [140, 50, 220, 118], "violet", { fond: 0.3, c: (x, y) => (P.rng() < 0.2 ? "violet" : "violet") });
    const fils = [[180, 96], [172, 90], [188, 90]];
    fils.forEach(([x, y], k) => {
      P.etape(k === 2 ? "carillon" : "goutte");
      P.ligne(x, y, x + (x - 180) * 0.15, 60 + k * 6, { pas: 2.4, r: 0.7, c: "rouge", t0: 0, t1: 0.18 });
      P.point(x + (x - 180) * 0.15, 60 + k * 6, 1.4, "rouge", 0.05);
    });
  };
  V.safran = vies.balance(180, 210, { ampl: 0.04, v: 1.1 });

  /* 5. Le cacao : quatre cabosses collées au tronc */
  D.cacao = (P) => {
    const tronq = (x, y) => Math.abs(x - 180) < 30 && y > 20;
    P.etape("souffle");
    forme(P, tronq, [150, 20, 210, 234], "encre", { fond: 0.2 });
    P.trace([[150, 20], [150, 234], [210, 234], [210, 20]], { pas: 2.6, r: 0.7, c: "encre" });
    P.semer((x, y) => tronq(x, y) && Math.abs((x - 180)) > 22, [158, 22, 202, 232], { d: 1.6, r: 0.65, c: "encre", proba: (x, y) => 0.4 + 0.6 * Math.exp(-Math.abs(x - 180) / 6) });
    [[150, 70], [212, 120], [148, 170], [214, 190]].forEach(([x, y], k) => {
      P.etape(k === 3 ? "carillon" : "goutte");
      P.semer((px, py) => ((px - x) / 16) ** 2 + ((py - y) / 24) ** 2 < 1, [x - 16, y - 24, x + 16, y + 24], { d: 1.3, r: 0.7, c: (x2, y2) => (Math.abs(x2 - x) / 16 > 0.7 ? "orange" : "orange") });
      for (let j = 0; j < 5; j++) P.ligne(x - 12 + j * 6, y - 20, x - 12 + j * 6, y + 20, { pas: 2.4, r: 0.5, c: "encre", t0: 0, t1: 0.15 });
    });
  };
  V.cacao = (p, i, t) => {
    if (p.c === "encre" && (Math.abs(p.x - 180) < 30)) return [0, 0, 1, 1];
    const k = proche(p.x, p.y, CACAO.map(([x, y]) => [x, y]));
    const [x, y] = CACAO[k];
    return [...tourne(p, x, y, 0.03 * Math.sin(t * 1.3 + k * 1.1)), 1, 1];
  };

  const QUESTIONS = [
    { dessin: "guitare", compte: 6, court: "6 cordes", question: "Combien de cordes a une guitare classique ?", choix: ["4", "6", "7", "12"], bonne: "6",
      info: "On les accorde mi, la, ré, sol, si, mi, de la plus grave à la plus aiguë.",
      cle: ["6", "mi … mi"], phrase: "Elle [commence et finit par un mi], deux octaves plus haut.", aVerifier: "rien" },
    { dessin: "flute8", compte: 8, court: "8 trous", question: "Combien de trous compte une flûte à bec soprano ?", choix: ["6", "7", "8", "10"], bonne: "8",
      info: "Sept trous sur le devant, et un derrière, que bouche le pouce de la main gauche.",
      cle: ["7 + 1", "8"], phrase: "[Sept devant, un derrière] : un par doigt, sauf le pouce droit, qui tient la flûte, et le petit doigt gauche.", aVerifier: "rien" },
    { dessin: "phalanges", compte: 14, court: "14 phalanges", question: "Combien de phalanges compte une main ?", choix: ["10", "12", "14", "15"], bonne: "14",
      info: "Trois par doigt, et deux seulement pour le pouce.",
      cle: ["3 × 4 + 2", "14"], phrase: "[Quatre doigts de trois, un pouce de deux] : 14 phalanges.", aVerifier: "rien" },
    { dessin: "safran", compte: 3, court: "Safran", question: "Quelle est l'épice la plus chère au monde, au poids ?", choix: ["La vanille", "Le safran", "La cardamome", "Le poivre"], bonne: "Le safran",
      info: "Ce sont les filaments rouges d'une fleur de crocus, cueillis à la main, trois par fleur.",
      cle: ["3 filaments", "par fleur"], phrase: "Chaque fleur n'en donne que [trois filaments], d'où son prix.", aVerifier: "rien" },
    { dessin: "cacao", court: "Cacao", question: "Où poussent les cabosses de cacao ?", choix: ["Au bout des branches", "Directement sur le tronc", "Sous la terre", "Sur des lianes"], bonne: "Directement sur le tronc",
      info: "Chaque cabosse contient une trentaine de fèves, entourées d'une pulpe blanche et sucrée.",
      cle: ["tronc"], phrase: "Le cacaoyer [porte ses fruits à même le tronc], comme s'ils y étaient collés.", aVerifier: "une trentaine à une cinquantaine de fèves par cabosse" },
  ];
  return { nom: "lot-06", DESSINS: D, VIES: V, VIES_TEXTE: VT, QUESTIONS };
})());
