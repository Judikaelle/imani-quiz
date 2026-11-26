/* 6d7c69c8-6c09-4574-8655-8ad51c04507f — Avec un tablier à 625 mètres au-dessus de la rivière Beipan, quel pont chinois, inauguré en 2025, est le plus haut du monde ? → Pont du canyon de Huajiang. Un pont suspendu au-dessus d'un canyon ; la toise, à côté, monte de la rivière à son tablier — 625 m —, un cran plus haut que les 565 m du pont Duge, record d'avant. */
import { aplat, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ponthuajiang";

// L'échelle verticale : 0,28 unité par mètre, depuis la rivière.
const RIVIERE = 222, K = 0.28;
const yDe = (m: number) => RIVIERE - m * K;
const TABLIER = yDe(625), DUGE = yDe(565);
const TOISE = 282;
const GAUCHE: [number, number][] = [[14, TABLIER + 6], [64, TABLIER + 6], [74, 90], [92, 128], [104, 160], [126, 196], [140, RIVIERE + 2], [14, RIVIERE + 2]];
const DROITE: [number, number][] = [[268, TABLIER + 6], [216, TABLIER + 6], [206, 84], [194, 120], [184, 158], [170, 192], [160, RIVIERE + 2], [268, RIVIERE + 2]];
const TOURS = [70, 210];

export const dessin: Dessin = (P) => {
  // Le décor : le plateau qui continue de part et d'autre.
  P.ligne(14, TABLIER + 6, 268, TABLIER + 6, { pas: 3.4, r: 0.5, c: "pale" });
  // Le canyon.
  P.etape("souffle");
  aplat(P, GAUCHE, "gris", { fond: 0.18, bord: 3 });
  aplat(P, DROITE, "gris", { fond: 0.18, bord: 3 });
  // La rivière Beipan, tout au fond.
  P.etape("goutte");
  P.semer((x, y) => y > RIVIERE - 5 && y < RIVIERE + 1 && x > 132 + (RIVIERE - y) * 1.6 && x < 168 - (RIVIERE - y) * 1.6, [128, RIVIERE - 6, 172, RIVIERE + 2], { d: 1.1, r: 0.7, c: "bleu" });
  // Le pont : le tablier, ses deux pylônes, son câble et ses suspentes.
  P.etape("goutte");
  for (const dy of [0, 2.4]) P.ligne(30, TABLIER + dy, 252, TABLIER + dy, { pas: 1.6, r: 0.8, c: "encre", t0: 0, t1: 0.25 });
  for (const x of TOURS) P.ligne(x, TABLIER + 4, x, TABLIER - 30, { pas: 1.6, r: 0.9, c: "encre" });
  const cable = (x: number) => TABLIER - 30 + 27 * (1 - ((x - 140) / 70) ** 2);
  P.trace(Array.from({ length: 29 }, (_, k): [number, number] => [70 + k * 5, cable(70 + k * 5)]), { pas: 1.8, r: 0.6, c: "encre", t0: 0.1, t1: 0.3 });
  for (const [a, b] of [[30, 70], [252, 210]]) P.ligne(a, TABLIER, b, TABLIER - 30, { pas: 1.8, r: 0.6, c: "encre", t0: 0.1, t1: 0.3 });
  for (let x = 82; x < 205; x += 12) P.ligne(x, cable(x), x, TABLIER, { pas: 2.2, r: 0.4, c: "encre", t0: 0.3 });
  // L'ancien record : le pont Duge, 565 m.
  P.etape("goutte");
  P.ligne(TOISE - 6, DUGE, TOISE + 6, DUGE, { pas: 1.4, r: 0.8, c: "gris" });
  P.ligne(TOISE, RIVIERE, TOISE, DUGE, { pas: 3, r: 0.6, c: "gris" });
  P.texte(TOISE + 10, DUGE + 3, "565 m", { aligne: "left", police: "sans", gras: true, taille: 13, c: "gris" });
  // La réponse : 625 m, de la rivière au tablier.
  P.etape("carillon");
  P.ligne(TOISE - 6, RIVIERE, TOISE + 6, RIVIERE, { pas: 1.4, r: 0.8, c: "rose" });
  P.ligne(TOISE - 6, TABLIER, TOISE + 6, TABLIER, { pas: 1.4, r: 0.8, c: "rose" });
  P.ligne(TOISE + 3, RIVIERE, TOISE + 3, TABLIER, { pas: 2, r: 0.9, c: "rose", t0: 0, t1: 0.3 });
  P.ligne(252, TABLIER, TOISE - 8, TABLIER, { pas: 3, r: 0.6, c: "rose" });
  P.texte(TOISE + 10, TABLIER - 4, "625 m", { aligne: "left", police: "sans", gras: true, taille: 16, c: "rose" });
};

// La rivière coule, au fond du canyon ; une lueur monte la toise jusqu'au tablier.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu") return [0, 0, 1 + 0.45 * Math.sin(t * 3 - p.x * 0.25), 1];
  if (p.c === "rose" && p.x > TOISE) {
    const u = p.y - (RIVIERE - ((t * 60) % 230));
    return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 120), 1];
  }
  return [0, 0, 1, 1];
};
