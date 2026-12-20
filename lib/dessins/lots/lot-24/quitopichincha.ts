/* 679b0287-62d5-43ee-b1cc-9cf3697bf446 — Bâtie sur les flancs du volcan Pichincha à environ 2 850 mètres d'altitude, quelle capitale sud-américaine est l'une des plus hautes du monde ? → Quito. Le Pichincha se dresse au-dessus du niveau de la mer, Quito s'étale à son pied, son panache de cendres passe sur la ville, et une cote mesure les 2 850 m. */
import { aLaDemande, boite, dansPoly, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "quitopichincha";

// Une échelle des altitudes : la mer à y = 212, 0,036 px par mètre.
const MER = 212, K = 0.036;
const yDe = (m: number) => MER - m * K;
const YQ = yDe(2850);
// Le relief, d'ouest en est : la pente vers le Pacifique, le cratère (environ 4 780 m), puis le replat où s'étend la ville.
const RELIEF: [number, number][] = [
  [22, yDe(500)], [60, yDe(1100)], [100, yDe(2000)], [132, yDe(3100)], [156, yDe(4100)], [172, yDe(4700)],
  [178, yDe(4784)], [183, yDe(4600)], [190, yDe(4600)], [195, yDe(4760)],
  [214, yDe(4200)], [236, yDe(3500)], [252, yDe(3000)], [262, YQ], [300, YQ + 0.6], [338, YQ - 0.4],
  [338, MER], [22, MER],
];
// La place de la cote, gardée claire.
const COTE = (x: number, y: number) => x > 206 && x < 338 && y > 150 && y < 180;
// Les maisons de Quito, posées sur le replat : x, largeur, hauteur.
const MAISONS: [number, number, number][] = [[265, 7, 7], [274, 6, 11], [282, 8, 8], [292, 6, 15], [300, 7, 10], [309, 6, 13], [317, 8, 7], [327, 7, 9]];
/**
 * Un champ calculé une fois, au chargement, sur une grille de pas `pas` — ici la distance signée au bord
 * (positive dedans) —, puis lu par interpolation bilinéaire : semer l'interroge des centaines de milliers de fois.
 */
function champ(f: (x: number, y: number) => number, [x0, y0, x1, y1]: readonly number[], pas = 1) {
  const w = Math.ceil((x1 - x0) / pas) + 2, h = Math.ceil((y1 - y0) / pas) + 2;
  const v = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = f(x0 + i * pas, y0 + j * pas);
  return (x: number, y: number) => {
    // Hors de la grille, on lit son bord : pas d'extrapolation.
    const u = Math.min(w - 1, Math.max(0, (x - x0) / pas)), s = Math.min(h - 1, Math.max(0, (y - y0) / pas));
    const i = Math.min(w - 2, Math.floor(u)), j = Math.min(h - 2, Math.floor(s));
    const a = u - i, b = s - j, k = j * w + i;
    return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + w] * (1 - a) + v[k + w + 1] * a) * b;
  };
}
// La distance signée au bord du relief (positive dedans), une fois pour toutes.
const SR = aLaDemande(() => champ((x, y) => (dansPoly(x, y, RELIEF) ? 1 : -1) * distBord(x, y, RELIEF), boite(RELIEF, 4)));
const XC = 186, YC = yDe(4600);

export const dessin: Dessin = (P) => {
  // Le décor : le niveau de la mer.
  P.ligne(16, MER + 2, 344, MER + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // Le volcan, de la mer à son cratère.
  P.etape("souffle");
  P.semer((x, y) => SR()(x, y) > 0, boite(RELIEF), {
    d: 1.7,
    r: 0.7,
    c: "encre",
    proba: (x, y) => {
      const b = Math.exp(-Math.abs(SR()(x, y)) / 2.4);
      return COTE(x, y) ? b * b : 0.1 + 0.9 * b;
    },
    t: (x) => (0.3 * (x - 22)) / 316,
  });
  // La ville, maison après maison sur le replat.
  P.etape("goutte");
  MAISONS.forEach(([x, w, h], k) => {
    P.semer((px, py) => px >= x && px <= x + w && py >= YQ - h && py <= YQ - 0.5, [x, YQ - h, x + w, YQ], { d: 1, r: 0.7, c: "rose", t: () => 0.03 * k });
  });
  P.texte(297, 78, "Quito", { police: "sans", gras: true, taille: 15, c: "rose" });
  // Le volcan est actif : un panache de cendres monte du cratère et dérive au-dessus de la ville.
  P.etape("tonnerre");
  P.semer(
    (x, y) => {
      const u = (x - XC) / 140;
      if (u < 0 || u > 1) return false;
      const yc = YC - 8 - 26 * Math.sqrt(u);
      const ep = 3 + 12 * u;
      return Math.abs(y - yc) < ep;
    },
    [XC, 4, 330, YC],
    { d: 2, r: (x) => 1.1 - 0.5 * ((x - XC) / 140), c: "gris", proba: (x) => 1 - 0.55 * ((x - XC) / 140), t: (x) => (0.4 * (x - XC)) / 140 },
  );
  // La cote : de la mer au replat, 2 850 m.
  P.etape("carillon");
  P.ligne(344, MER, 344, YQ, { pas: 2.2, r: 0.85, c: "rose", t0: 0, t1: 0.25 });
  for (const s of [-1, 1]) {
    P.ligne(344, YQ, 344 + s * 3, YQ + 4, { pas: 1.2, r: 0.8, c: "rose", t0: 0.25 });
    P.ligne(344, MER, 344 + s * 3, MER - 4, { pas: 1.2, r: 0.8, c: "rose" });
  }
  P.texte(337, 166, "2 850 m", { police: "titre", taille: 22, c: "rose", aligne: "right" });
};

// Les cendres dérivent vers l'est, et la ville luit sous elles, maison après maison.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "gris") return [1.6 * Math.sin(t * 0.9 + (p.x - XC) * 0.02), 0.8 * Math.sin(t * 1.3 + (p.x - XC) * 0.03), 1, 1];
  if (p.c === "rose" && p.y < YQ) {
    const k = MAISONS.findIndex(([x, w]) => p.x >= x - 0.5 && p.x <= x + w + 0.5);
    return [0, 0, k === Math.floor(t * 2.5) % MAISONS.length ? 1.45 : 1, 1];
  }
  return [0, 0, 1, 1];
};
