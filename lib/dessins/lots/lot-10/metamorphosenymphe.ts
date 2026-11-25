/* 69d0b821-393a-439a-81cf-3d4787cf4c83 — Quelle est la différence entre métamorphose complète et incomplète chez les insectes ? → La complète (papillon) passe par un stade de nymphe immobile entre la larve et l'adulte ; l'incomplète (sauterelle) n'en a pas. Deux lignes de vie : en bas, la sauterelle garde sa forme et grandit ; en haut, entre la chenille et le papillon, la nymphe immobile arrive en dernier. */
import { dansPoly, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "metamorphosenymphe";
const YH = 70, YB = 182;
const XS = [62, 180, 298];
// La chenille, de profil : des anneaux qui diminuent vers la queue, la tête à droite.
const ANNEAUX = Array.from({ length: 9 }, (_, k) => ({ x: XS[0] - 34 + k * 8, y: YH + 6 - 2.2 * Math.sin(k * 0.9), r: k === 8 ? 7.5 : 5 + k * 0.25 }));
const dansChenille = (x: number, y: number) => ANNEAUX.some((a) => Math.hypot(x - a.x, y - a.y) <= a.r);
// La nymphe : un fuseau pendu à une branche.
const NY0 = YH - 34, NY1 = YH + 30;
const dansNymphe = (x: number, y: number) => {
  if (y < NY0 || y > NY1) return false;
  const u = (y - NY0) / (NY1 - NY0);
  return Math.abs(x - XS[1] - 2 * Math.sin(u * 3)) <= 13 * Math.sin(Math.PI * u) ** 0.75 * (1 - 0.3 * u);
};
// Le papillon, vu de dessus : quatre ailes autour d'un corps.
const PX = XS[2], PY = YH;
const AILES = [-1, 1].flatMap((s) => [
  [[PX + s * 2, PY - 4], [PX + s * 22, PY - 30], [PX + s * 42, PY - 26], [PX + s * 38, PY - 4], [PX + s * 4, PY + 2]],
  [[PX + s * 3, PY + 2], [PX + s * 30, PY + 4], [PX + s * 32, PY + 22], [PX + s * 16, PY + 30], [PX + s * 3, PY + 12]],
]);
const dansAiles = (x: number, y: number) => AILES.some((a) => dansPoly(x, y, a));
// La sauterelle, de profil, tête à droite : la même forme, de plus en plus grande.
const TAILLES = [0.62, 0.82, 1.05];
const dansSauterelle = (cx: number, k: number) => (x: number, y: number) => {
  const u = (x - cx) / k, v = (y - YB) / k;
  const corps = (u / 30) ** 2 + ((v + 10) / 7.5) ** 2 <= 1;
  const tete = Math.hypot(u - 28, v + 13) <= 8;
  return corps || tete;
};
const sauterelle = (P: Parameters<Dessin>[0], cx: number, k: number) => {
  forme(P, dansSauterelle(cx, k), [cx - 32 * k, YB - 22 * k, cx + 38 * k, YB], "vert", { d: 1.3, fond: 0.3 });
  const L = (pts: number[][], r: number) => P.trace(pts.map(([u, v]) => [cx + u * k, YB + v * k]), { pas: 1.6, r: r * Math.max(0.7, k), c: "vert" });
  // La grande patte sauteuse : la cuisse remonte vers l'arrière, le tibia redescend.
  L([[4, -8], [-14, -22], [-22, -20]], 1.1);
  L([[-22, -20], [-30, 0]], 0.8);
  // Deux pattes de devant.
  L([[14, -5], [18, 0]], 0.7);
  L([[22, -6], [28, 0]], 0.7);
  // L'antenne.
  L([[32, -19], [44, -34], [52, -36]], 0.6);
  P.point(cx + 31 * k, YB - 14 * k, 1.2 * Math.max(0.7, k), "encre");
};
export const dessin: Dessin = (P) => {
  // Le décor : les deux lignes de vie, et la branche où pendra la nymphe.
  for (const y of [YH + 56, YB + 6]) {
    P.ligne(24, y, 330, y, { pas: 3.4, r: 0.6, c: "pale" });
    P.trace([[322, y - 5], [331, y], [322, y + 5]], { pas: 2.6, r: 0.6, c: "pale" });
  }
  P.ligne(XS[1] - 22, NY0 - 4, XS[1] + 22, NY0 - 4, { pas: 2.4, r: 0.8, c: "gris" });
  // La chenille.
  P.etape("goutte");
  forme(P, dansChenille, [XS[0] - 40, YH - 8, XS[0] + 40, YH + 16], "vert", { d: 1.4, fond: 0.3 });
  ANNEAUX.slice(1, 7).forEach((a) => P.ligne(a.x, a.y + a.r, a.x + 1, a.y + a.r + 4, { pas: 1.5, r: 0.7, c: "vert" }));
  P.point(ANNEAUX[8].x + 3, ANNEAUX[8].y - 2, 1.3, "encre");
  // Le papillon.
  P.etape("goutte");
  forme(P, dansAiles, [PX - 44, PY - 32, PX + 44, PY + 32], "orange", { d: 1.4, fond: 0.3 });
  P.ligne(PX, PY - 12, PX, PY + 24, { pas: 1.4, r: 1.1, c: "encre" });
  for (const s of [-1, 1]) P.trace([[PX, PY - 12], [PX + s * 6, PY - 26], [PX + s * 9, PY - 32]], { pas: 1.6, r: 0.6, c: "encre" });
  // La sauterelle : elle grandit de mue en mue, sans changer de forme.
  TAILLES.forEach((k, j) => {
    P.etape("goutte");
    sauterelle(P, XS[j] - 10, k);
  });
  // La nymphe immobile, entre la larve et l'adulte.
  P.etape("carillon");
  forme(P, dansNymphe, [XS[1] - 16, NY0, XS[1] + 16, NY1], "rose", { d: 1.3, fond: 0.3 });
  P.ligne(XS[1], NY0 - 4, XS[1], NY0, { pas: 1, r: 0.8, c: "rose" });
  P.texte(XS[1], NY1 + 12, "nymphe", { police: "sans", gras: true, taille: 15, c: "rose" });
};
// Le papillon bat des ailes, la chenille ondule, les sauterelles sautent ; la nymphe ne bouge pas.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) return [0, 1.2 * Math.sin(t * 3 - p.x * 0.25), 1, 1];
  if (p.e === 2 && p.c === "orange") {
    const s = 0.35 * (0.5 + 0.5 * Math.sin(t * 5));
    return [-(p.x - PX) * s, 0, 1, 1];
  }
  if (p.e >= 3 && p.e <= 5) {
    const j = p.e - 3;
    return [0, -5 * TAILLES[j] * Math.max(0, Math.sin(t * 2.2 - j * 1.3)) ** 2, 1, 1];
  }
  return [0, 0, 1, 1];
};
