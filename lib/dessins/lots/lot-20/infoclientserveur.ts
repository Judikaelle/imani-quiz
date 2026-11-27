/* 6b2ac4f0-d8ea-4b26-947f-d4d55443e889 — Quelle est la différence entre un langage « client » (HTML, CSS, JavaScript) et un langage « serveur » (PHP, Java, Python) ? → Le langage client s'exécute dans le navigateur, le langage serveur sur le serveur web. Le serveur fait tourner son code, en consultant sa base, avant d'envoyer la page ; elle file le long du fil, et le navigateur l'affiche et fait tourner le sien au carillon. */
import { forme, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "infoclientserveur";

const S = { x0: 40, y0: 56, x1: 108, y1: 176 };
const B = { x0: 196, y0: 56, x1: 332, y1: 176 };
const FIL_Y = 118;
const ROUE_S: [number, number] = [74, 142], ROUE_B: [number, number] = [298, 146];
const PAQUETS: [number, number][] = Array.from({ length: 4 }, (_, k): [number, number] => [124 + k * 19, FIL_Y]);

/** Une roue dentée : le code qui tourne. */
function roue(P: Pinceau, [cx, cy]: [number, number], R: number, c: Couleur) {
  const dedans = (x: number, y: number) => {
    const r = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
    return r >= R * 0.32 && r <= R * (Math.cos(8 * a) > 0.1 ? 1 : 0.76);
  };
  forme(P, dedans, [cx - R - 1, cy - R - 1, cx + R + 1, cy + R + 1], c, { d: 1.1, r: 0.65, fond: 0.25, e: 1.6, t0: 0, t1: 0.15 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le fil qui relie les deux.
  P.ligne(S.x1 + 4, FIL_Y, B.x0 - 4, FIL_Y, { pas: 3.4, r: 0.6, c: "pale" });
  // Le serveur, sa base de données, et son code qui tourne avant l'envoi.
  P.etape("souffle");
  P.trace(rect(S.x0, S.y0, S.x1, S.y1), { ferme: true, pas: 1.8, r: 0.85, c: "encre", t0: 0, t1: 0.25 });
  for (const y of [72, 86, 100]) {
    P.ligne(S.x0 + 8, y, S.x1 - 20, y, { pas: 2, r: 0.6, c: "encre", t0: 0.2 });
    P.point(S.x1 - 11, y, 1.6, "encre", 0.25);
  }
  P.texte((S.x0 + S.x1) / 2, 38, "serveur", { police: "sans", gras: true, taille: 15, c: "encre" });
  P.etape("goutte");
  const [bx, by] = [74, 200];
  P.ligne(bx, S.y1 + 1, bx, by - 7, { pas: 2, r: 0.6, c: "gris" });
  for (const y of [by - 5, by + 3, by + 11]) for (let k = 0; k <= 36; k++) { const a = (k / 36) * Math.PI * 2; if (y === by - 5 || Math.sin(a) > 0) P.point(bx + 22 * Math.cos(a), y + 5 * Math.sin(a), 0.75, "gris", 0.1 * (k / 36)); }
  for (const s of [-1, 1]) P.ligne(bx + s * 22, by - 5, bx + s * 22, by + 11, { pas: 1.6, r: 0.75, c: "gris" });
  P.etape("goutte");
  roue(P, ROUE_S, 22, "encre");
  // La page part, le long du fil.
  PAQUETS.forEach(([x, y]) => {
    P.etape("tic");
    P.trace([[x - 5, y - 7], [x + 2, y - 7], [x + 5, y - 4], [x + 5, y + 7], [x - 5, y + 7]], { ferme: true, pas: 1.3, r: 0.6, c: "gris", t0: 0, t1: 0.08 });
    for (const dy of [-2, 1, 4]) P.ligne(x - 3, y + dy, x + 3, y + dy, { pas: 1.5, r: 0.45, c: "gris", t0: 0.08 });
  });
  // Le navigateur la reçoit : sa fenêtre, puis la page affichée.
  P.etape("souffle");
  P.trace(rect(B.x0, B.y0, B.x1, B.y1), { ferme: true, pas: 1.8, r: 0.85, c: "encre", t0: 0, t1: 0.25 });
  P.ligne(B.x0, B.y0 + 14, B.x1, B.y0 + 14, { pas: 1.8, r: 0.7, c: "encre" });
  for (const k of [0, 1, 2]) P.point(B.x0 + 8 + k * 7, B.y0 + 7, 1.7, "encre", 0.2);
  P.texte((B.x0 + B.x1) / 2, 38, "navigateur", { police: "sans", gras: true, taille: 15, c: "rose" });
  P.etape("goutte");
  P.semer(() => true, [B.x0 + 10, B.y0 + 22, B.x1 - 10, B.y0 + 36], { d: 2.2, r: 0.6, c: "gris" });
  for (const [k, y] of [104, 116, 128, 140, 152, 164].entries()) P.ligne(B.x0 + 10, y, B.x0 + (k % 2 ? 58 : 70), y, { pas: 2, r: 0.7, c: "gris", t0: 0.04 * k });
  // Et son code à lui se met à tourner, là, chez la personne qui lit.
  P.etape("carillon");
  roue(P, ROUE_B, 24, "rose");
};

// Les deux codes tournent, chacun chez soi ; la page court le long du fil.
const ROUE_SERVEUR = 3, PREMIER_PAQUET = 4, ROUE_NAVIGATEUR = 10;
export const vie: Vie = vies.selon(
  [(p) => p.e === ROUE_SERVEUR, vies.tourne(...ROUE_S, { v: 0.5 })],
  [(p) => p.e === ROUE_NAVIGATEUR, vies.tourne(...ROUE_B, { v: -0.7 })],
  [(p) => p.e >= PREMIER_PAQUET && p.e < PREMIER_PAQUET + PAQUETS.length, vies.tour(PAQUETS, { v: 3, ampl: 1.35 })],
);
