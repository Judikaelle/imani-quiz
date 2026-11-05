/* Les pinceaux partagés par tous les lots de « Le truc qui reste ».
   Chargé après moteur.js (le vrai moteur du jeu, lib/dessins/planche.ts) et avant lots/*.js.
   Chaque lot fait LOTS.push({ nom, DESSINS, VIES, VIES_TEXTE, QUESTIONS }). */
var LOTS = [];
var Pinceaux = (() => {
  const { dansPoly, distBord, distSeg } = Moteur;
  const dist = (x, y, a, b) => Math.hypot(x - a, y - b);
  const borne = (u) => Math.max(0, Math.min(1, u));
  const poly = (n, cx, cy, R, rot = 0) => Array.from({ length: n }, (_, k) => { const a = rot + (2 * Math.PI * k) / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
  const boite = (pts, m = 2) => [Math.min(...pts.map((p) => p[0])) - m, Math.min(...pts.map((p) => p[1])) - m, Math.max(...pts.map((p) => p[0])) + m, Math.max(...pts.map((p) => p[1])) + m];
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

  /* ---------- Formes ---------- */
  // Un aplat : grains serrés au bord, clairsemés dedans — LA règle de tous les dessins.
  const aplat = (P, pts, c, o = {}) => P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 1.7, r: 0.7, c, proba: (x, y) => (o.fond ?? 0.3) + (1 - (o.fond ?? 0.3)) * Math.exp(-distBord(x, y, pts) / (o.bord ?? 4)), ...o });
  // La même chose pour n'importe quelle forme donnée par une fonction dedans(x, y).
  const forme = (P, dedans, bte, c, o = {}) => {
    const e = o.e ?? 2.4;
    P.semer(dedans, bte, { d: 1.5, r: 0.7, c, ...o, proba: (x, y) => (!dedans(x + e, y) || !dedans(x - e, y) || !dedans(x, y + e) || !dedans(x, y - e) ? 1 : (o.fond ?? 0.3)) });
  };
  // Une sphère éclairée d'en haut à gauche : l'ombre se fait en serrant les grains.
  const sphere = (P, cx, cy, R, clair, sombre, o = {}) => P.semer((x, y) => dist(x, y, cx, cy) <= R, [cx - R, cy - R, cx + R, cy + R], {
    d: o.d ?? 1.8,
    r: (x, y) => 0.5 + 0.45 * borne(dist(x, y, cx - R * 0.4, cy - R * 0.45) / (R * 1.5)),
    c: (x, y) => (P.rng() < borne(dist(x, y, cx - R * 0.4, cy - R * 0.45) / (R * 1.5)) ** 2 * 0.9 ? sombre : clair),
    proba: (x, y) => 0.12 + 0.88 * borne(dist(x, y, cx - R * 0.4, cy - R * 0.45) / (R * 1.4)),
    t: o.t ?? ((x, y) => (0.4 * dist(x, y, cx, cy)) / R),
  });
  // Un anneau (une ellipse épaisse) : les zéros, les anneaux, les orbites pleines.
  const anneau = (P, cx, cy, rx, ry, epaisseur, c, o = {}) => P.semer((x, y) => { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2, k = 1 - epaisseur / Math.min(rx, ry); return q < 1 && q > k * k; }, [cx - rx, cy - ry, cx + rx, cy + ry], {
    d: 1.3, r: 0.65, c, t: (x, y) => (0.25 * (Math.atan2(y - cy, x - cx) + Math.PI)) / (2 * Math.PI), ...o,
  });
  const etoile = (P, cx, cy, R, c, t = 0) => {
    const pts = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5; const r = k % 2 ? R * 0.42 : R; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 1.15, r: 0.6, c, t: () => t + P.rng() * 0.05 });
  };
  // Les côtés d'un polygone, un par étape.
  const bords = (P, pts, c, son = "goutte") => pts.forEach((A, k) => {
    const B = pts[(k + 1) % pts.length];
    P.etape(son);
    P.ligne(A[0], A[1], B[0], B[1], { pas: 2.6, r: 1.25, c, t0: 0, t1: 0.2 });
  });
  // Un nuage (une ville, une foule) : dense au centre.
  const nuage = (P, Q, c, R = 40) => P.disque(Q[0], Q[1], R, {
    d: 2.4, r: (x, y) => 1.2 - (0.6 * dist(x, y, Q[0], Q[1])) / R, c,
    proba: (x, y) => 1 - 0.85 * Math.pow(dist(x, y, Q[0], Q[1]) / R, 1.3),
    t: (x, y) => (0.3 * dist(x, y, Q[0], Q[1])) / R,
  });
  // Une barre de graphique, qui pousse de bas en haut.
  const barre = (P, x, bas, haut, largeur, c) => P.semer(() => true, [x - largeur / 2, haut, x + largeur / 2, bas], {
    d: 1.7, r: 0.7, c, proba: (px) => 0.35 + 0.65 * Math.exp(-Math.min(px - (x - largeur / 2), x + largeur / 2 - px) / 2.5), t: (px, py) => (0.5 * (bas - py)) / Math.max(1, bas - haut),
  });

  /* ---------- Ce qui fait vivre un dessin posé ----------
     Une vie reçoit (p, i, t) — un point, son rang, le temps en secondes — et rend
     [dx, dy, échelle, opacité]. Le jeu ajoute de lui-même un léger frémissement à tous. */
  const proche = (x, y, cs) => { let k = 0, m = Infinity; cs.forEach(([a, b], i) => { const d = (x - a) ** 2 + (y - b) ** 2; if (d < m) { m = d; k = i; } }); return k; };
  const tourne = (p, cx, cy, a) => { const dx = p.x - cx, dy = p.y - cy, c = Math.cos(a), s = Math.sin(a); return [dx * c - dy * s - dx, dx * s + dy * c - dy]; };
  const lueur = (p, cx, cy, t, v = 0.22, ampl = 0.7) => { const a = Math.atan2(p.y - cy, p.x - cx) / (2 * Math.PI) + 0.5; let u = (a - t * v) % 1; if (u < 0) u += 1; return 1 + ampl * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.003); };
  const tous = () => true;
  const RIEN = [0, 0, 1, 1];
  const vies = {
    // Une lueur fait le tour d'un centre.
    lueur: (cx, cy, o = {}) => (p, i, t) => ((o.filtre ?? tous)(p) ? [0, 0, lueur(p, cx, cy, t, o.v ?? 0.22, o.ampl ?? 0.7), 1] : RIEN),
    // La forme respire autour d'un centre.
    respire: (cx, cy, o = {}) => (p, i, t) => { if (!(o.filtre ?? tous)(p)) return RIEN; const s = (o.ampl ?? 0.025) * Math.sin(t * (o.v ?? 1.6)); return [(p.x - cx) * s, (p.y - cy) * s, 1, 1]; },
    // Elle flotte de haut en bas, en ondulant le long de x.
    flotte: (o = {}) => (p, i, t) => ((o.filtre ?? tous)(p) ? [0, (o.ampl ?? 2.4) * Math.sin(t * (o.v ?? 1.2) + p.x * (o.onde ?? 0.012)), 1, 1] : RIEN),
    // Une vague de grossissement passe le long de x (ou de y).
    vague: (o = {}) => (p, i, t) => { if (!(o.filtre ?? tous)(p)) return RIEN; const q = o.axe === "y" ? p.y : p.x, u = q - (((t * (o.v ?? 90)) % ((o.long ?? 360) + 60)) - 30); const g = Math.exp(-(u * u) / (o.large ?? 90)); return [0, 0, 1 + (o.ampl ?? 0.7) * g, 1]; },
    // Elle se balance autour d'un pivot.
    balance: (px, py, o = {}) => (p, i, t) => ((o.filtre ?? tous)(p) ? [...tourne(p, px, py, (o.ampl ?? 0.05) * Math.sin(t * (o.v ?? 1.2))), 1, 1] : RIEN),
    // Elle tourne en continu autour d'un centre.
    tourne: (cx, cy, o = {}) => (p, i, t) => ((o.filtre ?? tous)(p) ? [...tourne(p, cx, cy, t * (o.v ?? 0.3)), 1, 1] : RIEN),
    // Elle clignote, élément par élément (des centres donnés), à tour de rôle.
    tour: (centres, o = {}) => (p, i, t) => { if (!(o.filtre ?? tous)(p)) return RIEN; const k = proche(p.x, p.y, centres); return [0, 0, k === Math.floor(t * (o.v ?? 1.5)) % centres.length ? (o.ampl ?? 1.7) : 1, 1]; },
    // Plusieurs vies, chacune pour ses points : la première qui accepte le point l'emporte.
    // Il refuse un appel mal formé, au lieu de ne garder que la première paire en silence (lot 06, la flûte).
    selon: (...paires) => {
      paires.forEach((pr, k) => {
        if (!Array.isArray(pr) || pr.length !== 2 || typeof pr[0] !== "function" || typeof pr[1] !== "function")
          throw new Error(`vies.selon : la paire n° ${k + 1} doit être [filtre, vie], deux fonctions. Écris vies.selon([f1, v1], [f2, v2]), pas vies.selon([f1, v1, f2, v2])`);
      });
      return (p, i, t) => { for (const [filtre, vie] of paires) if (filtre(p)) return vie(p, i, t); return RIEN; };
    },
  };

  return { dansPoly, distBord, distSeg, dist, borne, poly, boite, rect, aplat, forme, sphere, anneau, etoile, bords, nuage, barre, proche, tourne, lueur, vies, RIEN };
})();
