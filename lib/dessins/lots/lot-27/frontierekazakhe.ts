/* 7d1447a6-905d-47bb-9de0-8ec542eee82a — Quelle frontière constitue la plus longue frontière terrestre continue (d'un seul tenant) entre deux pays au monde ? → Frontière Kazakhstan-Russie. Un schéma à l'échelle, déroulé en lignes droites : Canada–États-Unis en deux tronçons (6 400 et 2 491 km, 8 891 au total), puis Kazakhstan–Russie d'un seul trait (6 846 km, le plus bas des relevés), qui dépasse le plus long tronçon. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "frontierekazakhe";

// Les longueurs de l'information, en km : le total canado-américain, son plus long tronçon, et le plus bas des relevés russo-kazakhs.
const TOTAL = 8891, GRAND = 6400, KAZ = 6846;
const ALASKA = TOTAL - GRAND;
const X0 = 22, X1 = 338, TROU = 26;
const K = (X1 - X0 - TROU) / TOTAL; // unités de toile par km
const FIN_GRAND = X0 + GRAND * K, DEBUT_ALASKA = FIN_GRAND + TROU, FIN_KAZ = X0 + KAZ * K;
const Y_KAZ = 84, Y_CA = 156;

/** Un tronçon de frontière : un trait épais, avec une borne à chaque bout. */
function troncon(P: Pinceau, xa: number, xb: number, y: number, c: Couleur, duree: number) {
  for (const dy of [-1.1, 0, 1.1]) P.ligne(xa, y + dy, xb, y + dy, { pas: 1.5, r: 0.85, c, t0: 0, t1: duree });
  for (const [x, t] of [[xa, 0], [xb, duree]]) P.ligne(x, y - 7, x, y + 7, { pas: 1.3, r: 0.85, c, t0: t, t1: t });
}

export const dessin: Dessin = (P) => {
  // Le grand tronçon canado-américain, du Pacifique à l'Atlantique.
  P.etape("goutte");
  troncon(P, X0, FIN_GRAND, Y_CA, "gris", 0.4);
  P.texte(X0, Y_CA + 26, "Canada–États-Unis", { police: "sans", gras: true, taille: 14, c: "gris", aligne: "left" });
  // Le tronçon de l'Alaska, à part : la frontière est coupée en deux.
  P.etape("goutte");
  troncon(P, DEBUT_ALASKA, DEBUT_ALASKA + ALASKA * K, Y_CA, "gris", 0.2);
  // Le plus long tronçon s'arrête ici.
  P.etape("tic");
  for (let y = Y_CA - 12; y >= Y_KAZ - 14; y -= 3.2) P.point(FIN_GRAND, y, 0.6, "gris", (0.25 * (Y_CA - 12 - y)) / (Y_CA - Y_KAZ));
  // Kazakhstan–Russie, d'un seul tenant, va plus loin.
  P.etape("carillon");
  troncon(P, X0, FIN_KAZ, Y_KAZ, "rose", 0.5);
  P.texte(X0, Y_KAZ - 24, "Kazakhstan–Russie", { police: "sans", gras: true, taille: 14, c: "rose", aligne: "left" });
};

// Une lueur court d'un bout à l'autre de la frontière russo-kazakhe, sans jamais rencontrer de coupure.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const u = p.x - (((t * 70) % (FIN_KAZ - X0 + 60)) + X0 - 30);
  return [0, 0, 1 + 0.7 * Math.exp(-(u * u) / 120), 1];
};
