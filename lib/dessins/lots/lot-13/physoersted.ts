/* 3e8337d7-bdb1-4293-aaeb-33ca34416c12 — En avril 1820, quelle découverte capitale Hans Christian Ørsted fait-il devant ses étudiants, fondant l'électromagnétisme ? → Un courant électrique dévie l'aiguille d'une boussole proche. Un fil tendu au-dessus d'une boussole, parallèle à son aiguille : le courant passe, et l'aiguille tourne et se met en travers du fil. */
import { anneau, aplat, distSeg, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "physoersted";

// La boussole, vue en perspective : un disque couché.
const CX = 180, CY = 146, RB = 82, K = 0.62;
const proj = (u: number, v: number): [number, number] => [CX + u, CY + v * K];
// L'aiguille : un losange, pointe nord, pointe sud.
const L = 54, W = 7;
const DEVIE = (68 * Math.PI) / 180;
const pointe = (a: number, s: number, w: number) => proj(s * Math.cos(a) - w * Math.sin(a), s * Math.sin(a) + w * Math.cos(a));
const aiguille = (P: Pinceau, a: number, nord: Couleur, sud: Couleur) => {
  aplat(P, [pointe(a, L, 0), pointe(a, 0, W), pointe(a, 0, -W)], nord, { d: 1.2, r: 0.65, fond: 0.5, bord: 2 });
  aplat(P, [pointe(a, -L, 0), pointe(a, 0, -W), pointe(a, 0, W)], sud, { d: 1.2, r: 0.65, fond: 0.5, bord: 2 });
};
// Le fil, tendu au-dessus de l'aiguille au repos, porté par deux montants.
const YF = 62, XG = 40, XD = 320;

export const dessin: Dessin = (P) => {
  // Le décor : la table.
  P.ligne(22, 214, 338, 214, { pas: 3.4, r: 0.6, c: "pale" });
  // La boussole : son boîtier, ses repères, son nord.
  P.etape("souffle");
  anneau(P, CX, CY, RB, RB * K, 5, "encre");
  const bas: [number, number][] = Array.from({ length: 41 }, (_, k): [number, number] => [CX + RB * Math.cos((Math.PI * k) / 40), CY + 9 + RB * K * Math.sin((Math.PI * k) / 40)]);
  P.trace(bas, { pas: 1.8, r: 0.8, c: "encre" });
  for (const s of [-1, 1]) P.ligne(CX + s * RB, CY, CX + s * RB, CY + 9, { pas: 1.8, r: 0.8, c: "encre" });
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    P.ligne(...proj(66 * Math.cos(a), 66 * Math.sin(a)), ...proj(72 * Math.cos(a), 72 * Math.sin(a)), { pas: 1.4, r: 0.7, c: "gris" });
  }
  P.texte(CX + 62, CY - 14, "N", { police: "sans", gras: true, taille: 11, c: "gris" });
  // L'aiguille au repos : le long du fil.
  P.etape("goutte");
  aiguille(P, 0, "gris", "gris");
  // Le fil, et le courant qui le parcourt.
  P.etape("souffle");
  for (const x of [XG, XD]) {
    P.ligne(x, YF, x, CY, { pas: 2, r: 0.9, c: "encre", t0: 0, t1: 0.15 });
    P.ligne(x - 9, CY, x + 9, CY, { pas: 1.8, r: 0.9, c: "encre" });
  }
  P.ligne(XG, YF, XD, YF, { pas: 2.2, r: 1.1, c: "orange", t0: 0, t1: 0.3 });
  for (const x of [100, 180, 260]) P.trace([[x - 4, YF - 6], [x + 3, YF], [x - 4, YF + 6]], { pas: 1.4, r: 0.85, c: "orange" });
  P.texte(140, YF - 15, "I", { police: "sans", gras: true, taille: 14, c: "orange" });
  // L'aiguille dévie : elle se met en travers du fil.
  P.etape("carillon");
  aiguille(P, DEVIE, "rose", "encre");
  // Le quart de tour, en pointillé, au bord du cadran.
  const arc: [number, number][] = Array.from({ length: 17 }, (_, k): [number, number] => {
    const a = 0.22 + ((DEVIE - 0.36) * k) / 16;
    return proj(62 * Math.cos(a), 62 * Math.sin(a));
  });
  P.trace(arc, { pas: 2.2, r: 0.75, c: "rose", t0: 0.05, t1: 0.3 });
  const [[ax, ay], [bx, by]] = [arc[15], arc[16]];
  for (const s of [-1, 1]) {
    const a = Math.atan2(ay - by, ax - bx) + s * 0.55;
    P.ligne(bx, by, bx + 8 * Math.cos(a), by + 8 * Math.sin(a), { pas: 1.4, r: 0.75, c: "rose", t0: 0.3, t1: 0.3 });
  }
};

// Le courant court le long du fil ; l'aiguille, déviée, frémit autour de sa nouvelle direction.
const NORD = pointe(DEVIE, L, 0), SUD = pointe(DEVIE, -L, 0);
export const vie: Vie = vies.selon(
  [(p) => p.e === 3 && p.c === "orange", vies.vague({ v: 140, ampl: 0.8, large: 160 })],
  [(p) => p.e === 4 && distSeg(p.x, p.y, NORD, SUD) < W + 2, vies.balance(CX, CY, { ampl: 0.06, v: 2.6 })],
);
