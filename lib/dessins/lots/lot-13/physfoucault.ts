/* 6e303023-99e4-416b-9cd9-babe8876cd11 — En 1851, dans quel monument parisien Léon Foucault installe-t-il son pendule pour démontrer la rotation de la Terre devant le grand public ? → Le Panthéon. Un fil de 67 m, une sphère de 28 kg, et au sol le plan d'oscillation qui tourne trace après trace ; puis la coupole du Panthéon se referme autour. */
import { aplat, rect, sphere, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physfoucault";

const SOL = 216;
// Le point d'attache, sous la coupole, et la sphère au repos.
const PX = 180, PY = 46;
const SX = 180, SY = 184, SR = 8;
// Le plateau au sol, en perspective, et les traces successives du plan d'oscillation.
const TX = 180, TY = 204, TRX = 74, TRY = 9;
const TRACES = [90, 72, 54, 36, 18, 0].map((d) => (d * Math.PI) / 180);
// La coupe du Panthéon : la coupole, son tambour à colonnes, la lanterne, les murs.
const DX = 180, DY = 94, DRX = 76, DRY = 56, EP = 9;
const CORNICHE = 128;

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(20, SOL, 340, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // Le fil descend : 67 mètres.
  P.etape("goutte");
  P.ligne(PX, PY, SX, SY - SR, { pas: 2, r: 0.7, c: "encre", t0: 0, t1: 0.3 });
  P.texte(PX + 10, 158, "67 m", { aligne: "left", police: "sans", gras: true, taille: 14, c: "encre" });
  // La sphère : 28 kilos.
  P.etape("goutte");
  sphere(P, SX, SY, SR, "jaune", "orange", { d: 1.1 });
  P.texte(SX + 14, SY - 2, "28 kg", { aligne: "left", police: "sans", gras: true, taille: 14, c: "encre" });
  // Le plan d'oscillation tourne : une trace après l'autre sur le plateau.
  TRACES.forEach((a, k) => {
    P.etape("tic");
    const [ux, uy] = [TRX * Math.cos(a), TRY * Math.sin(a)];
    P.ligne(TX - ux, TY - uy, TX + ux, TY + uy, { pas: 2.4, r: 0.75, c: k === TRACES.length - 1 ? "encre" : "gris", t0: 0, t1: 0.12 });
  });
  // Et tout cela sous la coupole du Panthéon.
  P.etape("carillon");
  P.semer(
    (x, y) => {
      if (y > DY) return false;
      const q = ((x - DX) / DRX) ** 2 + ((y - DY) / DRY) ** 2;
      const qi = ((x - DX) / (DRX - EP)) ** 2 + ((y - DY) / (DRY - EP)) ** 2;
      return q <= 1 && qi > 1;
    },
    [DX - DRX, DY - DRY, DX + DRX, DY],
    { d: 1.3, r: 0.75, c: "rose", t: (x) => (0.3 * Math.abs(x - DX)) / DRX },
  );
  aplat(P, rect(DX - 7, DY - DRY - 16, DX + 7, DY - DRY + 1), "rose", { d: 1.3, r: 0.7, fond: 0.5, bord: 2 });
  P.point(DX, DY - DRY - 19, 1.6, "rose");
  // Le tambour : sa base, ses colonnes.
  P.ligne(DX - DRX - 4, DY + 1, DX + DRX + 4, DY + 1, { pas: 1.6, r: 0.8, c: "rose" });
  for (let x = DX - DRX + 4; x <= DX + DRX - 4; x += 12) if (Math.abs(x - PX) > 5) P.ligne(x, DY + 4, x, CORNICHE - 4, { pas: 2, r: 0.75, c: "rose" });
  P.ligne(86, CORNICHE, 274, CORNICHE, { pas: 1.6, r: 0.85, c: "rose" });
  P.ligne(90, CORNICHE + 4, 270, CORNICHE + 4, { pas: 2, r: 0.7, c: "rose" });
  // Les murs, jusqu'au sol.
  for (const x of [90, 262]) aplat(P, rect(x, CORNICHE + 5, x + 8, SOL - 1), "rose", { d: 1.3, r: 0.7, fond: 0.4, bord: 2 });
};

// Le pendule se balance depuis son attache ; les traces s'allument dans l'ordre où le plan a tourné.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1 || p.e === 2) {
    const a = 0.16 * Math.sin(t * 1.9);
    const [dx, dy] = [p.x - PX, p.y - PY];
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }
  if (p.e >= 3 && p.e <= 2 + TRACES.length) return [0, 0, p.e - 3 === Math.floor(t * 2.2) % TRACES.length ? 1.6 : 1, 1];
  return [0, 0, 1, 1];
};
