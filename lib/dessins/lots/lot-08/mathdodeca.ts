/* 2aaf1205-9f5d-461b-9fb7-53a0bc4b525f — Quel est le seul solide de Platon dont les faces sont des pentagones réguliers ? → Le dodécaèdre. Le dodécaèdre en perspective, puis son patron déplié : douze pentagones, posés un à un, le douzième au carillon. */
import { aplat, boite, dansPoly, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mathdodeca";
type V3 = [number, number, number];
const AY = 0.3, AX = -0.25;
const PHI = (1 + Math.sqrt(5)) / 2;
// Les vingt sommets du dodécaèdre régulier, et les douze normales de ses faces.
const SOMMETS: V3[] = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) {
  for (const c of [-1, 1]) SOMMETS.push([a, b, c]);
  SOMMETS.push([0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [a * PHI, 0, b / PHI]);
}
const NORMALES: V3[] = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) NORMALES.push([0, a * PHI, b], [b, 0, a * PHI], [a * PHI, b, 0]);
// La vue : une rotation, puis une projection orthographique.
const tourner = ([x, y, z]: V3): V3 => {
  const [ay, ax] = [AY, AX];
  const [x1, z1] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
  return [x1, y * Math.cos(ax) - z1 * Math.sin(ax), y * Math.sin(ax) + z1 * Math.cos(ax)];
};
const CX = 92, CY = 112, ECH = 37;
const ecran = (v: V3): [number, number] => {
  const [x, y] = tourner(v);
  return [CX + ECH * x, CY - ECH * y];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Chaque face : ses cinq sommets (les plus avancés dans la direction de sa normale), dans l'ordre du tour.
const FACES = NORMALES.map((n) => {
  const m = Math.max(...SOMMETS.map((v) => dot(v, n)));
  const ids = SOMMETS.map((_, k) => k).filter((k) => dot(SOMMETS[k], n) > m - 1e-6);
  const c = ids.reduce<V3>((s, k) => [s[0] + SOMMETS[k][0] / 5, s[1] + SOMMETS[k][1] / 5, s[2] + SOMMETS[k][2] / 5], [0, 0, 0]);
  const u0 = SOMMETS[ids[0]].map((x, i) => x - c[i]) as V3;
  const len = Math.hypot(...n);
  const nn = n.map((x) => x / len) as V3;
  const w: V3 = [nn[1] * u0[2] - nn[2] * u0[1], nn[2] * u0[0] - nn[0] * u0[2], nn[0] * u0[1] - nn[1] * u0[0]];
  ids.sort((p, q) => {
    const ang = (k: number) => { const d = SOMMETS[k].map((x, i) => x - c[i]) as V3; return Math.atan2(dot(d, w), dot(d, u0)); };
    return ang(p) - ang(q);
  });
  return { ids, devant: tourner(nn)[2] > 0, nn: tourner(nn) };
});
// Les trente arêtes, chacune avec ses deux faces.
const ARETES: { a: number; b: number; vue: boolean }[] = [];
FACES.forEach((f) => f.ids.forEach((a, k) => {
  const b = f.ids[(k + 1) % 5];
  if (a < b) ARETES.push({ a, b, vue: FACES.some((g) => g.devant && g.ids.includes(a) && g.ids.includes(b)) });
}));
// Le patron : deux rosaces de six pentagones, la seconde retournée autour du milieu d'une arête.
const PATRON: [number, number][][] = (() => {
  const R = 1 / (2 * Math.sin(Math.PI / 5));
  const centre = Array.from({ length: 5 }, (_, k): [number, number] => [R * Math.cos(-Math.PI / 2 + (2 * Math.PI * k) / 5), R * Math.sin(-Math.PI / 2 + (2 * Math.PI * k) / 5)]);
  const sym = (p: [number, number][], m: [number, number]) => p.map(([x, y]): [number, number] => [2 * m[0] - x, 2 * m[1] - y]);
  const milieu = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const rosace = [centre, ...centre.map((a, i) => sym(centre, milieu(a, centre[(i + 1) % 5])))];
  const M = milieu(rosace[3][0], rosace[3][1]);
  const tout = [...rosace, ...rosace.map((p) => sym(p, M))];
  const pts = tout.flat();
  const [x0, x1, y0, y1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
  const k = Math.min((338 - 182) / (x1 - x0), (226 - 14) / (y1 - y0));
  const [ox, oy] = [260 - (k * (x0 + x1)) / 2, 120 - (k * (y0 + y1)) / 2];
  return tout.map((p) => p.map(([x, y]): [number, number] => [ox + k * x, oy + k * y]));
})();
const CENTRES = PATRON.map((p): [number, number] => [p.reduce((s, v) => s + v[0], 0) / 5, p.reduce((s, v) => s + v[1], 0) / 5]);
export const dessin: Dessin = (P) => {
  // Le solide : ses faces de devant ombrées, ses arêtes cachées en pâle.
  P.etape("souffle");
  const lumiere: V3 = [-0.45, 0.6, 0.66];
  FACES.filter((f) => f.devant).forEach((f) => {
    const b = Math.max(0, dot(f.nn, lumiere));
    aplat(P, f.ids.map((k) => ecran(SOMMETS[k])), "gris", { d: 2.1, r: 0.6 + 0.3 * (1 - b), fond: 0.06 + 0.4 * (1 - b), bord: 1.2 });
  });
  for (const { a, b, vue } of ARETES) {
    const [p, q] = [ecran(SOMMETS[a]), ecran(SOMMETS[b])];
    P.ligne(p[0], p[1], q[0], q[1], vue ? { pas: 1.6, r: 0.95, c: "encre" } : { pas: 3.6, r: 0.55, c: "pale" });
  }
  // Le patron : douze pentagones, un par étape.
  PATRON.forEach((p, k) => {
    P.etape(k === 11 ? "carillon" : "tic");
    P.trace(p, { ferme: true, pas: 1.6, r: 0.8, c: "rose", t0: 0, t1: 0.12 });
    P.semer((x, y) => dansPoly(x, y, p) && distBord(x, y, p) > 2.2, boite(p), { d: 3.6, r: 0.6, c: "rose", t0: 0.05, t1: 0.15 });
    if (k === 11) P.texte(CX, 222, "12 faces", { police: "sans", gras: true, taille: 17, c: "rose" });
  });
};
// Les douze faces du patron s'allument à tour de rôle.
export const vie: Vie = vies.tour(CENTRES, { filtre: (p) => p.c === "rose", v: 2.2, ampl: 1.6 });
