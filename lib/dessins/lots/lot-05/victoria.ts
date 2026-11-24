/* d7b45c78-05a8-42d8-b90f-257ca1873a04 — Quel navigateur portugais a dirigé la première expédition à faire le tour du monde par voie maritime, achevée en 1522 ? → Fernand de Magellan. Cinq navires et 237 hommes au départ : seule la Victoria rentre, avec dix-huit hommes. */
import { aplat, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "victoria";

const MER = 58;
const NAVIRES = [54, 117, 180, 243, 306]; // la Victoria est la dernière
// Les 237 hommes : 11 rangées de 20, et une de 17.
const HOMMES: [number, number][] = [];
for (let k = 0; k < 237; k++) HOMMES.push([66 + (k % 20) * 12, 92 + Math.floor(k / 20) * 11]);

/** Un navire : une coque et son mât, puis deux voiles. */
function coque(P: Pinceau, x: number, c: Couleur) {
  aplat(P, [[x - 22, MER - 10], [x + 22, MER - 10], [x + 15, MER], [x - 15, MER]], c, { d: 1.2, r: 0.7, fond: 0.4, bord: 2 });
  P.ligne(x, MER - 10, x, MER - 46, { pas: 1.6, r: 0.75, c });
}
function voiles(P: Pinceau, x: number, voile: Couleur) {
  aplat(P, [[x - 13, MER - 42], [x + 13, MER - 42], [x + 11, MER - 28], [x - 11, MER - 28]], voile, { d: 1.2, r: 0.6, fond: 0.35, bord: 2 });
  aplat(P, [[x - 16, MER - 26], [x + 16, MER - 26], [x + 13, MER - 13], [x - 13, MER - 13]], voile, { d: 1.2, r: 0.6, fond: 0.35, bord: 2 });
}

export const dessin: Dessin = (P) => {
  // Le décor : la ligne de la mer.
  for (let x = 20; x <= 340; x += 2.6) P.point(x, MER + 2 + 1.2 * Math.sin(x * 0.15), 0.6, "bleu");
  // Les cinq navires du départ ; la Victoria vient en dernier.
  NAVIRES.slice(0, 4).forEach((x) => {
    P.etape("goutte");
    coque(P, x, "gris");
    voiles(P, x, "pale");
  });
  P.etape("goutte");
  coque(P, NAVIRES[4], "encre");
  // Les 237 hommes du départ : 219 ne rentreront pas…
  const ordre = HOMMES.map((_, k) => k);
  for (let k = ordre.length - 1; k > 0; k--) {
    const j = Math.floor(P.rng() * (k + 1));
    [ordre[k], ordre[j]] = [ordre[j], ordre[k]];
  }
  const rentres = new Set(ordre.slice(0, 18));
  P.etape("souffle");
  HOMMES.forEach(([x, y], k) => {
    if (!rentres.has(k)) P.point(x, y, 1.3, "gris", (0.5 * k) / 237);
  });
  P.texte(46, 152, "237", { police: "sans", gras: true, taille: 15, c: "gris", aligne: "right" });
  // …dix-huit rentrent, sur la Victoria.
  P.etape("carillon");
  voiles(P, NAVIRES[4], "rose");
  HOMMES.forEach(([x, y], k) => {
    if (rentres.has(k)) P.bille(x, y, 3.2, "rose", 0);
  });
  P.texte(314, 152, "18", { police: "titre", gras: true, taille: 24, c: "rose", aligne: "left" });
};

// Les navires tanguent ; les dix-huit s'allument tour à tour.
export const vie: Vie = (p, _i, t) => {
  if (p.y < MER + 1 && p.e > 0) {
    const k = NAVIRES.findIndex((x) => Math.abs(p.x - x) < 26);
    const a = 0.05 * Math.sin(t * 1.3 + k * 1.1);
    const dx = p.x - NAVIRES[k];
    const dy = p.y - MER;
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }
  if (p.c === "rose") {
    const k = HOMMES.findIndex(([x, y]) => Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4);
    return [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 2 - k * 0.07)), 1];
  }
  return [0, 0, 1, 1];
};
