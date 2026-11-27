/* 24d5d19b-d59b-46a8-8f97-518476d323eb — De quel groupe de mammifères terrestres les baleines et autres cétacés descendent-ils, selon la phylogénie moderne ? → Les artiodactyles, comme l'hippopotame. Un arbre : les autres mammifères partent sur des branches lointaines ; sur celle des artiodactyles, l'hippopotame et la baleine partagent le même rameau. */
import { dist, distSeg, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "cetaceshippo";
const ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
// L'hippopotame, de profil, tourné vers la gauche : le corps en tonneau, la grosse tête, le mufle large, quatre pattes courtes.
const HIPPO = (x: number, y: number) =>
  ell(x, y, 162, 64, 34, 19) ||
  ell(x, y, 125, 58, 17, 14) ||
  ell(x, y, 108, 67, 13, 12) ||
  ell(x, y, 124, 46, 4, 4) ||
  ell(x, y, 134, 44, 3, 4.5) ||
  [140, 152, 174, 186].some((a) => x >= a && x <= a + 9 && y >= 70 && y <= 90);
// La baleine, tournée vers la droite : un corps fuselé à grosse tête, la nageoire, la queue relevée et ses deux lobes, le souffle.
const XQ = 238, XT = 326, YB = 64;
const demiCorps = (x: number) => {
  const u = (x - XQ) / (XT - XQ);
  if (u < 0 || u > 1) return -1;
  return u < 0.62 ? 4 + 16 * Math.sin((Math.PI / 2) * (u / 0.62)) : 20 * Math.sqrt(1 - ((u - 0.62) / 0.38) ** 2);
};
const tri = (x: number, y: number, a: number[], b: number[], c: number[]) => {
  const s = (p: number[], q: number[]) => (x - q[0]) * (p[1] - q[1]) - (p[0] - q[0]) * (y - q[1]);
  const [d1, d2, d3] = [s(a, b), s(b, c), s(c, a)];
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};
const QUEUE = [[XQ + 4, YB], [231, YB - 8], [227, YB - 18]];
const BALEINE = (x: number, y: number) =>
  Math.abs(y - YB) <= demiCorps(x) * (y > YB ? 0.85 : 1) ||
  distSeg(x, y, QUEUE[0], QUEUE[1]) <= 4.5 ||
  distSeg(x, y, QUEUE[1], QUEUE[2]) <= 3.5 ||
  tri(x, y, [227, YB - 16], [208, YB - 30], [215, YB - 20]) ||
  tri(x, y, [227, YB - 16], [246, YB - 30], [239, YB - 20]) ||
  tri(x, y, [292, YB + 9], [306, YB + 9], [288, YB + 26]);
// L'arbre : la racine, le nœud des autres mammifères, celui des artiodactyles, et le rameau commun.
const RACINE: [number, number] = [176, 228], AUTRES: [number, number] = [76, 178], ARTIO: [number, number] = [238, 180], RAMEAU: [number, number] = [208, 128];
const BOUTS: [number, number][] = [[34, 118], [70, 110], [106, 116]];
const branche = (P: Parameters<Dessin>[0], a: [number, number], b: [number, number], c: "encre" | "gris" | "rose") =>
  P.ligne(a[0], a[1], b[0], b[1], { pas: 1.8, r: 0.95, c, t0: 0, t1: 0.25 });
export const dessin: Dessin = (P) => {
  // Le décor : le pied de l'arbre.
  P.ligne(RACINE[0], 236, RACINE[0], RACINE[1], { pas: 1.8, r: 0.8, c: "pale" });
  // Les autres mammifères : des branches lointaines.
  P.etape("goutte");
  branche(P, RACINE, AUTRES, "gris");
  for (const b of BOUTS) {
    branche(P, AUTRES, b, "gris");
    P.bille(b[0], b[1] - 5, 5, "gris", 0.25);
  }
  // Les artiodactyles, ongulés à doigts pairs.
  P.etape("goutte");
  branche(P, RACINE, ARTIO, "encre");
  branche(P, ARTIO, [334, 132], "encre");
  P.bille(334, 127, 5, "gris", 0.25);
  P.texte(300, 204, "artiodactyles", { police: "sans", gras: true, taille: 14, c: "encre" });
  // L'hippopotame, au bout du rameau.
  P.etape("souffle");
  branche(P, ARTIO, RAMEAU, "encre");
  branche(P, RAMEAU, [164, 92], "encre");
  forme(P, HIPPO, [94, 38, 197, 91], "encre", { d: 1.4, r: 0.72, fond: 0.28, t: (x) => (0.25 * (x - 94)) / 103 });
  P.texte(150, 24, "hippopotame", { police: "sans", gras: true, taille: 14, c: "encre" });
  // La baleine, sur le même rameau : son plus proche parent vivant.
  P.etape("carillon");
  branche(P, RAMEAU, [276, 86], "rose");
  P.disque(RAMEAU[0], RAMEAU[1], 4.5, { d: 1, r: 0.8, c: "rose" });
  forme(P, BALEINE, [206, 32, 328, 92], "bleu", { d: 1.4, r: 0.72, fond: 0.3, t: (x) => (0.25 * (x - 206)) / 122 });
  P.point(314, YB - 4, 1.6, "encre", 0.25);
  // Le souffle, au-dessus de la tête.
  for (const s of [-1, 1]) for (let k = 0; k <= 8; k++) P.point(304 + s * (1.5 + k * 1.6), YB - 22 - 2.6 * k + 0.22 * k * k, 0.85, "bleu", 0.25 + 0.02 * k);
};
// La baleine nage : une onde descend vers la queue, nulle à la tête ; le nœud commun bat doucement.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu" || (p.c === "encre" && p.x > 300 && p.y < 70)) {
    const u = Math.max(0, (XT - p.x) / (XT - 206));
    return [0, 3.2 * u * u * Math.sin(t * 2.4 - p.x * 0.05), 1, 1];
  }
  if (p.c === "rose" && dist(p.x, p.y, RAMEAU[0], RAMEAU[1]) <= 5) return [0, 0, 1 + 0.4 * Math.max(0, Math.sin(t * 3)), 1];
  return [0, 0, 1, 1];
};
