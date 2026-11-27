/* eb3c60fa-7246-4c1d-84e0-7c538c3d6f3b — Que désigne le « cloud » en informatique, au sens le plus large ? → Des serveurs accessibles via Internet, ainsi que les logiciels et bases de données qui s'y exécutent. Un ordinateur portable tire un fil jusqu'au nuage des schémas de réseau, et dans le nuage apparaissent, baie après baie, les serveurs de quelqu'un d'autre. */
import { dist, forme, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "cloudserveurs";

// Le nuage : quatre bosses sur un fond plat.
const BOSSES: [number, number, number][] = [
  [186, 104, 30],
  [228, 78, 42],
  [276, 92, 34],
  [312, 112, 22],
];
const BAS = 134;
const dansNuage = (x: number, y: number) => y <= BAS && ((x >= 182 && x <= 314 && y >= 100) || BOSSES.some(([a, b, r]) => dist(x, y, a, b) <= r));

// Trois baies de serveurs, quatre tiroirs chacune.
const BAIES = [208, 240, 272];
const HAUT = 64, LARGE = 24, TIROIR = 15;
const VOYANTS: [number, number][] = BAIES.flatMap((x) => Array.from({ length: 4 }, (_, k): [number, number] => [x + LARGE / 2 - 5, HAUT + k * TIROIR + TIROIR / 2]));

// Le portable, posé sur la table.
const ECRAN = rect(44, 128, 108, 170);
const SOCLE: [number, number][] = [[38, 172], [114, 172], [124, 184], [28, 184]];
const FIL: [number, number][] = [[118, 176], [140, 170], [156, 156], [164, 134]];

export const dessin: Dessin = (P) => {
  // Le décor : le bord de la table.
  P.ligne(16, 188, 150, 188, { pas: 3.4, r: 0.6, c: "pale" });
  // L'ordinateur à soi.
  P.etape("goutte");
  P.trace(ECRAN, { ferme: true, pas: 1.6, r: 0.8, c: "encre" });
  P.trace(rect(50, 134, 102, 164), { ferme: true, pas: 2.6, r: 0.5, c: "gris" });
  P.trace(SOCLE, { ferme: true, pas: 1.6, r: 0.8, c: "encre" });
  // Le fil qui part vers Internet.
  P.etape("goutte");
  P.trace(FIL, { pas: 3, r: 0.9, c: "encre", t0: 0, t1: 0.3 });
  // Le nuage des schémas de réseau.
  P.etape("souffle");
  forme(P, dansNuage, [150, 30, 340, BAS], "gris", { d: 1.5, r: 0.75, fond: 0.05, t: (x) => (0.3 * (x - 150)) / 190 });
  // Dedans, les serveurs : une baie après l'autre.
  BAIES.forEach((x, k) => {
    P.etape(k === BAIES.length - 1 ? "carillon" : "tic");
    P.trace(rect(x - LARGE / 2, HAUT, x + LARGE / 2, HAUT + 4 * TIROIR), { ferme: true, pas: 1.4, r: 0.75, c: "encre" });
    for (let j = 1; j < 4; j++) P.ligne(x - LARGE / 2 + 2, HAUT + j * TIROIR, x + LARGE / 2 - 2, HAUT + j * TIROIR, { pas: 1.8, r: 0.5, c: "encre" });
    for (let j = 0; j < 4; j++) {
      const y = HAUT + j * TIROIR + TIROIR / 2;
      P.ligne(x - LARGE / 2 + 4, y, x + 2, y, { pas: 2, r: 0.4, c: "gris" });
      P.point(x + LARGE / 2 - 5, y, 1.4, "rose", 0.05 * j);
    }
  });
};

// Les voyants des serveurs clignotent tour à tour ; des paquets filent le long du fil.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") {
    const k = VOYANTS.findIndex(([a, b]) => Math.abs(p.x - a) < 1 && Math.abs(p.y - b) < 1);
    return [0, 0, k === Math.floor(t * 4) % VOYANTS.length || k === Math.floor(t * 4 + 5) % VOYANTS.length ? 1.8 : 1, 1];
  }
  if (p.e === 2) {
    const u = (p.dt / 0.3 - ((t * 0.8) % 1.4) + 0.2) * 8;
    return [0, 0, 1 + 0.9 * Math.exp(-u * u), 1];
  }
  return [0, 0, 1, 1];
};
