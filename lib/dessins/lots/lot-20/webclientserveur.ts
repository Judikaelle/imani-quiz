/* 5c6fcb47-ba0a-40b4-b71d-0161f09d5150 — Sur le Web, quelle est la différence entre un « client » et un « serveur » ? → Le client consulte les sites web, le serveur les héberge et les distribue aux clients. Un petit écran et une grosse machine : la requête part de l'écran vers la machine, puis la page revient s'afficher sur l'écran. */
import { forme, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "webclientserveur";

const SOL = 198;
// L'écran du client.
const EC = { x0: 28, y0: 92, x1: 132, y1: 160 };
// La machine qui sert, plus grande.
const SV = { x0: 240, y0: 30, x1: 326, y1: SOL };
const TIROIRS = [52, 80, 108, 136, 164];
const Y_ALLER = 108, Y_RETOUR = 140;
const XA = 144, XB = 228;

const dansRect = (x: number, y: number, r: { x0: number; y0: number; x1: number; y1: number }, m = 0) =>
  x >= r.x0 + m && x <= r.x1 - m && y >= r.y0 + m && y <= r.y1 - m;

function fleche(P: Pinceau, x0: number, x1: number, y: number, c: Couleur, r: number) {
  P.ligne(x0, y, x1, y, { pas: 3.4, r, c, t0: 0, t1: 0.25 });
  const s = Math.sign(x1 - x0);
  for (const k of [-1, 1]) P.ligne(x1, y, x1 - s * 8, y + k * 6, { pas: 1.8, r, c, t0: 0.25, t1: 0.3 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(16, SOL, 344, SOL, { pas: 3.4, r: 0.6, c: "pale" });

  // Le client : un écran, sur son pied.
  P.etape("souffle");
  forme(P, (x, y) => dansRect(x, y, EC) && !dansRect(x, y, EC, 6), [EC.x0, EC.y0, EC.x1, EC.y1], "encre", { d: 1.3, fond: 0.6 });
  forme(P, (x, y) => (Math.abs(x - 80) <= 5 && y > EC.y1 && y < SOL - 6) || (Math.abs(x - 80) <= 26 && y >= SOL - 6 && y <= SOL), [52, EC.y1, 108, SOL], "encre", {
    d: 1.4,
  });
  P.texte(80, 216, "client", { police: "sans", gras: true, taille: 16, c: "encre" });

  // Le serveur : une grosse machine, ses tiroirs et leurs voyants.
  P.etape("souffle");
  forme(P, (x, y) => dansRect(x, y, SV), [SV.x0, SV.y0, SV.x1, SV.y1], "encre", { d: 1.5, fond: 0.05 });
  for (const y of TIROIRS) {
    P.trace(rect(SV.x0 + 10, y, SV.x1 - 10, y + 16), { ferme: true, pas: 2, r: 0.65, c: "gris", t0: 0.1, t1: 0.3 });
    P.point(SV.x1 - 18, y + 8, 1.8, "vert", 0.3);
  }
  P.texte((SV.x0 + SV.x1) / 2, 216, "serveur", { police: "sans", gras: true, taille: 16, c: "encre" });

  // La requête part de l'écran vers le serveur.
  P.etape("goutte");
  fleche(P, XA, XB, Y_ALLER, "gris", 1);

  // La page revient, et s'affiche sur l'écran.
  P.etape("carillon");
  fleche(P, XB, XA, Y_RETOUR, "rose", 1.1);
  const [px0, py0, px1, py1] = [62, 103, 98, 151];
  P.trace([[px0, py0], [px1 - 9, py0], [px1, py0 + 9], [px1, py1], [px0, py1]], { ferme: true, pas: 1.8, r: 0.8, c: "rose", t0: 0.2, t1: 0.4 });
  for (let k = 0; k < 5; k++) P.ligne(px0 + 6, py0 + 14 + k * 7, px1 - (k === 4 ? 16 : 6), py0 + 14 + k * 7, { pas: 2, r: 0.65, c: "rose", t0: 0.35, t1: 0.45 });
};

// Les échanges circulent : une bosse file vers le serveur sur la requête, vers l'écran sur la réponse ;
// les voyants du serveur clignotent l'un après l'autre.
const bosse = (u: number) => 1 + 0.9 * Math.exp(-(u * u) / 60);
export const vie: Vie = (p, _i, t) => {
  if (p.e === 3) return [0, 0, bosse(p.x - (XA + ((t * 60) % (XB - XA + 20)))), 1];
  if (p.e === 4 && Math.abs(p.y - Y_RETOUR) < 7 && p.x > XA - 2) return [0, 0, bosse(p.x - (XB - ((t * 60) % (XB - XA + 20)))), 1];
  if (p.c === "vert") {
    const k = TIROIRS.findIndex((y) => Math.abs(p.y - (y + 8)) < 2);
    return [0, 0, k === Math.floor(t * 3) % TIROIRS.length ? 1.8 : 1, 1];
  }
  return [0, 0, 1, 1];
};
