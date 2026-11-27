/* 7fac3cb8-3743-4796-a2f4-5ab1804f4646 — Sur quel principe immunologique repose la vaccination ? → L'induction de cellules mémoires capables de reconnaître rapidement l'agent pathogène lors d'une exposition future. Sur une ligne du temps : le vaccin, un agent inactivé, n'éveille qu'une réponse lente et faible ; des cellules mémoires restent ; la vraie infection déclenche aussitôt une réponse bien plus forte. */
import { tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "vaccinmemoire";

const SOL = 200;
const VACCIN: [number, number] = [70, 50];
const INFECTION: [number, number] = [252, 50];
const MEMOIRES: [number, number][] = [[202, SOL - 6], [215, SOL - 6], [228, SOL - 6]];
// Une réponse : une bosse posée sur la ligne du temps.
const bosse = (x0: number, x1: number, h: number) => (x: number) => {
  const u = (x - x0) / (x1 - x0);
  return u <= 0 || u >= 1 ? 0 : h * Math.sin(Math.PI * u) ** 2;
};
const LENTE = bosse(96, 192, 42);
const VIVE = bosse(256, 334, 150);

/** Un virus : un corps rond, hérissé de huit pointes. */
function virus(P: Pinceau, [x, y]: [number, number], c: Couleur, plein: boolean) {
  if (plein) P.disque(x, y, 9, { d: 1.7, r: 0.7, c });
  P.cercle(x, y, 9, { pas: plein ? 1.6 : 3.2, r: 0.85, c });
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + 0.2;
    P.ligne(x + 9 * Math.cos(a), y + 9 * Math.sin(a), x + 14 * Math.cos(a), y + 14 * Math.sin(a), { pas: 1.6, r: 0.7, c });
    P.point(x + 15.5 * Math.cos(a), y + 15.5 * Math.sin(a), 1.5, c);
  }
  // Le moment où il entre, jusqu'à la ligne du temps.
  P.ligne(x, y + 20, x, SOL - 3, { pas: 4, r: 0.55, c: "pale" });
}

/** Une réponse immunitaire : l'aire sous la bosse, serrée sur son bord. */
function reponse(P: Pinceau, x0: number, x1: number, f: (x: number) => number, c: Couleur) {
  P.semer((x, y) => y <= SOL && y >= SOL - f(x), [x0, SOL - 152, x1, SOL], {
    d: 1.6,
    r: 0.75,
    c,
    proba: (x, y) => 0.22 + 0.78 * Math.exp(-(y - (SOL - f(x))) / 2.5),
    t: (x) => (0.35 * (x - x0)) / (x1 - x0),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : la ligne du temps.
  P.ligne(24, SOL, 336, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // Le vaccin : un agent inactivé, en pointillé.
  P.etape("goutte");
  virus(P, VACCIN, "gris", false);
  P.texte(VACCIN[0], 18, "vaccin", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Une première réponse, tardive et faible.
  P.etape("souffle");
  reponse(P, 96, 192, LENTE, "gris");
  // Des cellules mémoires restent.
  P.etape("goutte");
  MEMOIRES.forEach(([x, y], k) => P.bille(x, y, 5, "rose", 0.08 * k));
  // La vraie infection.
  P.etape("faux");
  virus(P, INFECTION, "rouge", true);
  P.texte(INFECTION[0], 18, "infection", { police: "sans", gras: true, taille: 15, c: "rouge" });
  // La réponse de la mémoire : aussitôt, et bien plus forte.
  P.etape("carillon");
  reponse(P, 256, 334, VIVE, "rose");
};

// Les virus tournent sur eux-mêmes, les cellules mémoires battent, une vague parcourt la réponse forte.
export const vie: Vie = (p, _i, t) => {
  if ((p.e === 1 || p.e === 4) && p.y < 70) {
    const [cx, cy] = p.e === 1 ? VACCIN : INFECTION;
    return [...tourne(p, cx, cy, 0.25 * Math.sin(t * 0.9)), 1, 1];
  }
  if (p.e === 3) {
    const k = MEMOIRES.findIndex(([x]) => Math.abs(p.x - x) <= 6);
    return [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 3 - k * 1.2)), 1];
  }
  if (p.e === 5) {
    const u = p.x - (256 + ((t * 40) % 110) - 15);
    return [0, 0, 1 + 0.5 * Math.exp(-(u * u) / 60), 1];
  }
  return [0, 0, 1, 1];
};
