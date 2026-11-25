/* 5d6e2dfa-f047-436d-8066-c629f75ae4d7 — Quelle forme du carbone, aux molécules de 60 atomes dessinant un ballon de football, est découverte en 1985 par Kroto, Curl et Smalley, prix Nobel de chimie 1996 ? → Le buckminsterfullerène. La molécule C60 en ballon : sa cage de liaisons, puis ses 60 atomes de carbone un à un (ceux de derrière en pâle), puis ses pentagones qui en font un ballon de football. */
import { aplat, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimiefullerene";

// L'icosaèdre tronqué : les permutations paires de (0, ±1, ±3φ), (±1, ±(2+φ), ±2φ), (±φ, ±2, ±(2φ+1)).
const PHI = (1 + Math.sqrt(5)) / 2;
type V3 = [number, number, number];
const signes = (v: V3): V3[] => {
  const r: V3[] = [[v[0], v[1], v[2]]];
  for (let i = 0; i < 3; i++) if (v[i] !== 0) r.push(...r.map((w): V3 => w.map((c, j) => (j === i ? -c : c)) as V3));
  return r;
};
const paires = (v: V3): V3[] => [v, [v[1], v[2], v[0]], [v[2], v[0], v[1]]];
const BRUT: V3[] = ([[0, 1, 3 * PHI], [1, 2 + PHI, 2 * PHI], [PHI, 2, 2 * PHI + 1]] as V3[]).flatMap((v) => paires(v).flatMap(signes));
// Tourné pour montrer un pentagone de face, puis penché un peu, pour qu'on voie un ballon et pas un schéma.
const tourner = ([x, y, z]: V3): V3 => {
  const a = Math.atan(1 / PHI) + 0.32, b = 0.38;
  const [y1, z1] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  return [x * Math.cos(b) + z1 * Math.sin(b), y1, -x * Math.sin(b) + z1 * Math.cos(b)];
};
const R3 = Math.sqrt(9 * PHI * PHI + 1);
const CX = 172, CY = 116, ECH = 96 / R3;
const ATOMES = BRUT.map(tourner).map(([x, y, z]) => ({ x: CX + ECH * x, y: CY - ECH * y, z: z / R3 }));
// Les liaisons : les paires d'atomes à distance 2 (l'arête), 90 en tout.
const LIAISONS: [number, number][] = [];
BRUT.forEach((a, i) => BRUT.forEach((b, j) => { if (j > i && Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) < 1e-6) LIAISONS.push([i, j]); }));
// Les douze pentagones : autour de chaque sommet de l'icosaèdre, (0, ±1, ±φ) et ses permutations paires, les cinq atomes les plus proches.
const PENTAGONES = ([[0, 1, PHI]] as V3[]).flatMap((v) => paires(v).flatMap(signes)).map((c) => {
  const cinq = BRUT.map((a, i) => [Math.hypot(a[0] - c[0] * 3, a[1] - c[1] * 3, a[2] - c[2] * 3), i] as const).sort((p, q) => p[0] - q[0]).slice(0, 5).map(([, i]) => i);
  const t = tourner(c);
  const [mx, my] = [cinq.reduce((s, i) => s + ATOMES[i].x, 0) / 5, cinq.reduce((s, i) => s + ATOMES[i].y, 0) / 5];
  const tour = [...cinq].sort((i, j) => Math.atan2(ATOMES[i].y - my, ATOMES[i].x - mx) - Math.atan2(ATOMES[j].y - my, ATOMES[j].x - mx));
  return { pts: tour.map((i): [number, number] => [ATOMES[i].x, ATOMES[i].y]), z: t[2] / Math.hypot(...t) };
});
// Les atomes dans l'ordre où on les compte : ceux de devant d'abord, en tournant.
const ORDRE = ATOMES.map((_, i) => i).sort((i, j) => {
  const [a, b] = [ATOMES[i], ATOMES[j]];
  if (a.z > 0 !== b.z > 0) return a.z > 0 ? -1 : 1;
  return Math.atan2(a.y - CY, a.x - CX) - Math.atan2(b.y - CY, b.x - CX);
});

export const dessin: Dessin = (P) => {
  if (ATOMES.length !== 60 || LIAISONS.length !== 90 || PENTAGONES.length !== 12) throw new Error("le C60 n'a pas 60 atomes, 90 liaisons et 12 pentagones");
  // Le décor : l'ombre du ballon au sol.
  P.semer((x, y) => ((x - CX) / 70) ** 2 + ((y - 224) / 6) ** 2 <= 1, [CX - 70, 218, CX + 70, 230], { d: 2.2, r: 0.55, c: "pale" });
  // La cage des liaisons : nettes devant, pâles derrière.
  P.etape("souffle");
  for (const [i, j] of [...LIAISONS].sort(([a], [b]) => ATOMES[a].z - ATOMES[b].z)) {
    const [a, b] = [ATOMES[i], ATOMES[j]];
    const devant = a.z + b.z > 0;
    P.ligne(a.x, a.y, b.x, b.y, { pas: devant ? 1.9 : 3, r: devant ? 0.75 : 0.5, c: devant ? "encre" : "pale", t0: 0, t1: 0.2 });
  }
  // Les soixante atomes de carbone, un par un.
  ORDRE.forEach((i) => {
    P.etape("tic");
    const a = ATOMES[i];
    if (a.z > 0) P.bille(a.x, a.y, 3.4 + 1.2 * a.z, "encre", 0);
    else P.bille(a.x, a.y, 2.2, "gris", 0);
  });
  // La réponse : les pentagones de devant, et c'est un ballon de football.
  P.etape("carillon");
  for (const { pts, z } of PENTAGONES) if (z > 0.05) aplat(P, pts, "rose", { d: 1.5, fond: 0.45, bord: 2.5 });
  P.texte(318, 118, "C60", { police: "titre", taille: 30, c: "rose" });
};

// Le ballon tourne lentement sur lui-même.
export const vie: Vie = vies.tourne(CX, CY, { v: 0.12, filtre: (p) => p.e > 0 });
