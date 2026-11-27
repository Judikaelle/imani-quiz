/* db52d899-2390-48fa-a351-4800cd445274 — Quelle est la plus grande planète du Système solaire ? → Jupiter. Une balance : les sept autres planètes, à la même échelle que Jupiter, se posent une à une sur un plateau ; Jupiter, Grande Tache rouge comprise, fait pencher l'autre à elle seule. */
import { dist, sphere, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "astrojupiter";

// La balance : un fléau de deux bras égaux, penché du côté de Jupiter.
const PX = 188, PY = 140, BRAS = 86, PENTE = 0.14, TIGE = 16, DEMI = 70;
const bout = (s: -1 | 1, a = PENTE): [number, number] => [PX + s * BRAS * Math.cos(a), PY - s * BRAS * Math.sin(a)];
const [XG, YG] = bout(-1), [XD, YD] = bout(1);
const PLATG = YG - TIGE, PLATD = YD - TIGE;

// Les rayons, à l'échelle (rayons moyens en km, Jupiter = 69 911).
const RJ = 32;
const echelle = (km: number) => (RJ * km) / 69911;
const AUTRES = [
  { km: 58232, x: 308, anneaux: true }, // Saturne
  { km: 25362, x: 241.6 }, // Uranus
  { km: 24622, x: 267.3 }, // Neptune
  { km: 6371, x: 223.5 }, // la Terre
  { km: 6052, x: 216.5 }, // Vénus
  { km: 3390, x: 210.5 }, // Mars
  { km: 2440, x: 207 }, // Mercure
].map((p) => ({ ...p, R: echelle(p.km) }));
const JUPITER: [number, number] = [XG, PLATG - RJ - 0.8];

/** Un plateau : une coupelle à peine creusée, sur sa tige. */
function plateau(P: Pinceau, x: number, yb: number, y: number) {
  P.ligne(x, yb, x, y, { pas: 1.8, r: 0.8, c: "encre" });
  P.trace(Array.from({ length: 41 }, (_, k) => [x - DEMI + (k * 2 * DEMI) / 40, y + 3 * Math.sin((Math.PI * k) / 40)] as const), { pas: 1.6, r: 0.85, c: "encre" });
  P.ligne(x - DEMI, y, x + DEMI, y, { pas: 2.4, r: 0.55, c: "encre" });
}

export const dessin: Dessin = (P) => {
  // Le décor : le pied, la colonne et le fléau penché, avec ses deux plateaux.
  P.trace([[PX - 34, 222], [PX - 18, 212], [PX + 18, 212], [PX + 34, 222]], { ferme: true, pas: 2.2, r: 0.7, c: "gris" });
  P.ligne(PX, 212, PX, PY + 4, { pas: 2, r: 0.8, c: "gris" });
  P.ligne(XG, YG, XD, YD, { pas: 1.8, r: 0.95, c: "encre" });
  P.cercle(PX, PY, 3.2, { pas: 1.3, r: 0.7, c: "encre" });
  plateau(P, XG, YG, PLATG);
  plateau(P, XD, YD, PLATD);
  // Les sept autres planètes, une à une, sur le même plateau.
  AUTRES.forEach(({ x, R, anneaux }, k) => {
    P.etape("tic");
    const y = PLATD - R - 0.6;
    if (R > 4) sphere(P, x, y, R, "pale", "gris", { d: R > 20 ? 1.5 : 1.1 });
    else P.bille(x, y, R, "gris", 0);
    if (anneaux)
      P.semer((px, py) => {
        const q = ((px - x) / (R * 1.45)) ** 2 + ((py - y) / (R * 0.26)) ** 2;
        return q < 1 && q > 0.62 && !(py < y && dist(px, py, x, y) < R);
      }, [x - R * 1.45, y - R * 0.3, x + R * 1.45, y + R * 0.3], { d: 1.1, r: 0.6, c: "gris" });
    if (k === 6) P.texte(XD, 182, "les 7 autres", { police: "sans", gras: true, taille: 14, c: "gris" });
  });
  // Jupiter, seule, l'emporte : ses bandes, et la Grande Tache rouge.
  P.etape("carillon");
  const [jx, jy] = JUPITER;
  const ombre = (x: number, y: number) => Math.min(1, dist(x, y, jx - RJ * 0.4, jy - RJ * 0.45) / (RJ * 1.5));
  const bande = (y: number) => Math.floor(((y - jy) / RJ + 1) * 4.5) % 2 === 1;
  P.semer((x, y) => dist(x, y, jx, jy) <= RJ, [jx - RJ, jy - RJ, jx + RJ, jy + RJ], {
    d: 1.25,
    r: (x, y) => 0.5 + 0.45 * ombre(x, y),
    c: (x, y) => (bande(y) ? "orange" : "jaune"),
    proba: (x, y) => (dist(x, y, jx, jy) > RJ - 2 ? 1 : (bande(y) ? 0.55 : 0.2) + 0.45 * ombre(x, y)),
    t: (x, y) => (0.3 * dist(x, y, jx, jy)) / RJ,
  });
  P.semer((x, y) => ((x - jx - 10) / 6.5) ** 2 + ((y - jy - 11) / 3.8) ** 2 <= 1, [jx + 3, jy + 7, jx + 17, jy + 15], { d: 0.95, r: 0.75, c: "rouge", t0: 0.3, t1: 0.35 });
  P.texte(XG, 182, "Jupiter", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Le fléau oscille doucement autour de sa pente ; chaque plateau monte et descend avec son bout.
export const vie: Vie = (p, _i, t) => {
  const d = 0.025 * Math.sin(t * 1.3);
  if (p.y > PY + 6 && Math.abs(p.x - PX) < 40) return [0, 0, 1, 1];
  const surFleau = Math.abs(p.x - PX) <= BRAS + 1 && Math.abs(p.y - (PY + ((PX - p.x) * Math.tan(PENTE)))) < 4;
  if (surFleau || dist(p.x, p.y, PX, PY) < 5) return [...tourne(p, PX, PY, -d), 1, 1];
  const s = p.x < PX ? -1 : 1;
  const [, y1] = bout(s, PENTE + d);
  return [0, y1 - (s < 0 ? YG : YD), 1, 1];
};
