/* Cinq questions nouvelles, et leurs dessins au pointillé (27 octobre 2026).
   Elles ne sont ni dans le lot de démo, ni dans « Points de mémoire », ni dans les lots
   précédents. Les dessins utilisent le pinceau du jeu (lib/dessins/planche.ts) : ce qui
   précède le premier P.etape() est le décor, chaque P.etape(son) ouvre un élément important. */
LOTS.push((() => {
  const { dansPoly, distBord, dist, borne, aplat, sphere, etoile, nuage, bords, anneau, tourne, vies } = Pinceaux;
  const D = {}, V = {}, VT = {};

  // ---------- Cuisine ----------
  D.fourchette = (P) => {
    // Trois couverts posés : le décor, semé d'un coup, dentelure vers le haut.
    P.semer(() => true, [40, 40, 320, 200], { d: 2.4, r: 0.5, c: "gris", proba: () => 0.25 });
    // La fourchette : tige + quatre dents, une par étape.
    P.etape("souffle");
    P.trace([[120, 60], [120, 190]], { pas: 3.2, r: 0.7, c: "encre" });
    P.etape("tic");
    [[108, 60], [120, 56], [132, 60], [120, 190]].forEach(([x, y]) => { P.etape("goutte"); P.ligne(x, y, x, y + 18, { pas: 2.6, r: 0.7, c: "encre" }); });
    // Le couteau : lame + poignée.
    P.etape("souffle");
    aplat(P, [[182, 64], [196, 64], [196, 150], [188, 196], [176, 196]], "rose", { fond: 0.3 });
    // La cuillère : cuvette ronde + poignée.
    P.etape("souffle");
    sphere(P, 264, 74, 16, "bleu", "indigo");
    P.trace([[264, 88], [264, 196]], { pas: 3.2, r: 0.7, c: "bleu" });
    // La réponse : quatre dents.
    P.etape("carillon");
    P.texte(120, 44, "4 dents", { police: "titre", taille: 24, c: "rouge" });
  };

  D.couteau = (P) => {
    // Trois couteaux : le décor, semés d'un coup, tiges vers le bas.
    P.semer(() => true, [60, 60, 300, 200], { d: 2.6, r: 0.5, c: "gris", proba: () => 0.2 });
    // Couteau à beurre : court et épais (le piège : le plus « imposant »).
    P.etape("souffle");
    aplat(P, [[84, 70], [104, 70], [104, 150], [92, 196], [82, 196]], "rouge", { fond: 0.28 });
    // Couteau à pain : long, dentelé, mais léger.
    P.etape("souffle");
    P.trace([[168, 70], [168, 150], [224, 150], [224, 70]], { ferme: true, pas: 3, r: 0.7, c: "bleu" });
    P.ligne(168, 70, 224, 70, { pas: 4, r: 0.7, c: "bleu" });
    // Le couteau de chef : le plus long, le courbé, le tout-usage.
    P.etape("souffle");
    aplat(P, [[262, 66], [278, 66], [284, 110], [276, 196], [262, 196]], "vert", { fond: 0.3 });
    // La réponse : le plus long.
    P.etape("carillon");
    P.ligne(270, 58, 270, 200, { pas: 3, r: 0.9, c: "rouge", t0: 0, t1: 0.2 });
    P.texte(270, 44, "le plus long", { aligne: "center", c: "rouge", police: "sans", gras: true, taille: 13 });
  };

  // ---------- Instruments ----------
  D.trombone = (P) => {
    // Le tube replié, décor : une boucle et la tige.
    P.cercle(110, 170, 34, { pas: 3.4, r: 0.6, c: "gris" });
    P.etape("souffle");
    P.trace([[110, 136], [110, 66], [250, 66], [250, 136], [250, 170]], { pas: 3.4, r: 0.7, c: "encre" });
    // Les sept positions coulissantes, une par étape.
    P.etape("tic");
    for (let k = 0; k < 7; k++) { const x = 130 + k * 18; P.etape("goutte"); P.ligne(x, 60, x, 132, { pas: 2.6, r: 0.85, c: "rose", t0: 0, t1: 0.18 }); }
    P.etape("carillon");
    P.texte(180, 210, "7 positions", { police: "titre", taille: 24, c: "rouge" });
  };

  D.flutebec = (P) => {
    // Le tube droit, décor : une extrémité fermée.
    P.etape("souffle");
    P.trace([[110, 70], [110, 170], [250, 170], [250, 70]], { pas: 3.2, r: 0.7, c: "encre" });
    // Les six trous, un par étape.
    P.etape("tic");
    const trous = [130, 148, 166, 184, 202, 220];
    trous.forEach((x) => { P.etape("goutte"); P.cercle(x, 120, 8, { pas: 2.4, r: 0.7, c: "rose" }); });
    // La réponse : six trous.
    P.etape("carillon");
    P.texte(180, 210, "6 trous", { police: "titre", taille: 24, c: "rouge" });
  };

  // ---------- Corps humain ----------
  D.main = (P) => {
    // Paume : décor semé d'un coup, dense au bord.
    P.etape("souffle");
    const paume = (x, y) => dist(x, y, 160, 130) < 52 || (x > 82 && x < 240 && y > 60 && y < 190);
    const doigts = (x, y) => (x > 104 && x < 122 && y > 30 && y < 118) || (x > 130 && x < 148 && y > 18 && y < 110) || (x > 156 && x < 174 && y > 22 && y < 116) || (x > 182 && x < 200 && y > 34 && y < 124) || (x > 206 && x < 224 && y > 60 && y < 130);
    const e = 2.2;
    P.semer(paume, [78, 56, 242, 196], {
      d: 1.5, r: 0.7, c: "rose",
      proba: (x, y) => (!paume(x + e, y) || !paume(x - e, y) || !paume(x, y + e) || !paume(x, y - e) ? 1 : 0.3),
      t: (x, y) => (0.4 * dist(x, y, 160, 120)) / 64,
    });
    P.etape("goutte");
    P.semer(doigts, [100, 16, 228, 130], { d: 1.4, r: 0.7, c: "rose", proba: (x, y) => (!doigts(x + e, y) || !doigts(x - e, y) || !doigts(x, y + e) || !doigts(x, y - e) ? 1 : 0.3), t: (x, y) => (0.4 * dist(x, y, 160, 70)) / 60 });
    // Quatorze phalanges marquées (3 × 4 doigts + 2 × pouce), une par étape.
    P.etape("tic");
    const phalanges = [[113, 70], [113, 92], [113, 114], [139, 62], [139, 84], [139, 106], [165, 66], [165, 88], [165, 110], [191, 78], [191, 100], [215, 92], [215, 110]];
    phalanges.forEach(([x, y]) => { P.etape("goutte"); P.cercle(x, y, 5, { pas: 2.2, r: 0.6, c: "rouge" }); });
    // La réponse : 27 os.
    P.etape("carillon");
    P.texte(160, 220, "27 os", { police: "titre", taille: 28, c: "rouge" });
  };

  /* ---------------- Ce qui les fait vivre ---------------- */
  V.fourchette = vies.selon([(p) => p.c === "rouge", vies.lueur(120, 44, { ampl: 0.8 })], [(p) => p.c === "bleu", vies.flotte({ ampl: 1.6 })], [(p) => p.c === "rose", vies.flotte({ ampl: 1.6 })], [(p) => true, vies.flotte({ ampl: 1.4 })]);
  V.couteau = vies.selon([(p) => p.c === "rouge", vies.balance(270, 130, { ampl: 0.03 })], [(p) => true, vies.flotte({ ampl: 1.2 })]);
  V.trombone = vies.selon([(p) => p.c === "rose", vies.flotte({ ampl: 3, onde: 0.06 })], [(p) => true, vies.flotte({ ampl: 1 })]);
  V.flutebec = vies.selon([(p) => p.c === "rose", vies.vague({ axe: "x", ampl: 0.6, large: 60 })], [(p) => true, vies.flotte({ ampl: 1 })]);
  V.main = vies.respire(160, 120, { ampl: 0.02 });

  const QUESTIONS = [
    { dessin: "fourchette", court: "4 dents", question: "Combien de dents a une fourchette classique ?", choix: ["3", "4", "5", "6"], bonne: "4",
      info: "On en compte quatre en général : deux larges et deux étroites entre les deux. Le couteau, lui, n'en a pas.",
      cle: ["4", "carré"], phrase: "Une fourchette, [quatre dents, comme les quatre coins d'un carré]." },
    { dessin: "couteau", court: "Le couteau", question: "Le couteau le plus long de la collection, c'est lequel ?", choix: ["Le couteau à beurre", "Le couteau à pain", "Le couteau de chef", "Tous la même longueur"], bonne: "Le couteau de chef",
      info: "Le couteau à pain est aussi long, mais il est dentelé et léger ; le couteau de chef est le plus long et le courbé, c'est le tout-usage de la cuisine.",
      cle: ["chef", "tout-usage"], phrase: "Le piège : [on devine le plus efficace à l'épaisseur], alors que c'est le plus long et le courbé." },
    { dessin: "trombone", court: "7 positions", question: "Combien de positions coulissantes a le tube d'un trombone ?", choix: ["5", "6", "7", "8"], bonne: "7",
      info: "Chaque position allonge le tube d'un demi-ton ; la septième donne la note la plus grave de la position de base.",
      cle: ["7", "montée"], phrase: "Le tube [monte sept marches, une par position], comme un escalier qui s'allonge." },
    { dessin: "flutebec", court: "6 trous", question: "Combien de trous a une flûte à bec ?", choix: ["5", "6", "7", "8"], bonne: "6",
      info: "Cinq trous en dessous (quatre doigts + un pouce) et un sixième pour le son le plus haut ; on en bouche cinq et on souffle dans l'autre bout.",
      cle: ["6", "cinq mains"], phrase: "[Cinq trous pour les doigts, un pour le pouce] : six trous, et une main complète presque." },
    { dessin: "main", court: "27 os", question: "Combien d'os compte une main humaine ?", choix: ["19", "21", "27", "33"], bonne: "27",
      info: "Huit os carpiens, cinq métacarpiens et quatorze phalanges : 8 + 5 + 14 = 27. Le pied, lui, en a 26.",
      cle: ["8+5+14", "27"], phrase: "[Huit carpiens, cinq métacarpiens, quatorze phalanges] : 27 os pour cinq doigts." },
  ];

  return { nom: "lot-05", DESSINS: D, VIES: V, VIES_TEXTE: VT, QUESTIONS };
})());
