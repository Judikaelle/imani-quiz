/* a58f80fa-2b70-49e0-b5b0-6aa9e3980dd0 — Quelle expérience d'optique de 1887 a échoué à détecter l'« éther luminifère » et préparé le terrain à la relativité restreinte ? → L'expérience de Michelson-Morley. L'interféromètre vu d'en haut : la lumière se partage entre deux bras perpendiculaires, revient, et les deux rayons ressortent ensemble, sans le moindre décalage — résultat nul. */
import { sphere, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physmichelson";

// La lame séparatrice au centre ; deux bras de même longueur, l'un vers la droite, l'autre vers le haut.
const SX = 160, SY = 112, BRAS = 94;
const SOURCE: [number, number] = [36, SY];
const ECRAN = 204;

export const dessin: Dessin = (P) => {
  // L'appareil : la source, la lame à 45°, les deux miroirs, le détecteur.
  P.etape("souffle");
  sphere(P, SOURCE[0], SOURCE[1], 12, "jaune", "orange", { d: 1.3 });
  P.ligne(SX - 11, SY + 11, SX + 11, SY - 11, { pas: 1.3, r: 0.9, c: "encre" });
  P.semer(() => true, [SX + BRAS, SY - 14, SX + BRAS + 4, SY + 14], { d: 1.1, r: 0.75, c: "encre" });
  P.semer(() => true, [SX - 14, SY - BRAS - 4, SX + 14, SY - BRAS], { d: 1.1, r: 0.75, c: "encre" });
  P.semer((x, y) => Math.abs(x - SX) <= 12 && y >= ECRAN - 4 && y <= ECRAN + 4, [SX - 12, ECRAN - 4, SX + 12, ECRAN + 4], { d: 1.1, r: 0.75, c: "encre" });
  // La lumière arrive sur la lame.
  P.etape("goutte");
  P.ligne(SOURCE[0] + 15, SY, SX - 3, SY, { pas: 3.2, r: 1, c: "orange", t0: 0, t1: 0.25 });
  // Le premier bras : aller et retour, le long du mouvement de la Terre.
  P.etape("goutte");
  P.ligne(SX + 4, SY - 2, SX + BRAS - 3, SY - 2, { pas: 3.2, r: 1, c: "orange", t0: 0, t1: 0.2 });
  P.ligne(SX + BRAS - 3, SY + 2, SX + 4, SY + 2, { pas: 3.2, r: 1, c: "orange", t0: 0.2, t1: 0.4 });
  // Le second bras, perpendiculaire.
  P.etape("goutte");
  P.ligne(SX - 2, SY - 4, SX - 2, SY - BRAS + 3, { pas: 3.2, r: 1, c: "orange", t0: 0, t1: 0.2 });
  P.ligne(SX + 2, SY - BRAS + 3, SX + 2, SY - 4, { pas: 3.2, r: 1, c: "orange", t0: 0.2, t1: 0.4 });
  // Les deux rayons ressortent ensemble, côte à côte, sans décalage.
  P.etape("carillon");
  for (const dx of [-2, 2]) P.ligne(SX + dx, SY + 6, SX + dx, ECRAN - 7, { pas: 3.2, r: 1, c: "rose", t0: 0, t1: 0.2 });
  P.texte(SX + 24, ECRAN - 1, "résultat nul", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "left" });
};

// Une même lueur court dans les deux bras à la fois : elle revient au même instant des deux côtés.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "orange" && p.c !== "rose") return [0, 0, 1, 1];
  // Le chemin parcouru depuis la source, le même pour les deux bras.
  let s: number;
  if (p.e === 2) s = p.x - SOURCE[0];
  else if (p.e === 3 || p.e === 4) {
    const d = p.e === 3 ? p.x - SX : SY - p.y;
    const retour = p.e === 3 ? p.y > SY : p.x > SX;
    s = SX - SOURCE[0] + (retour ? 2 * BRAS - d : d);
  } else s = SX - SOURCE[0] + 2 * BRAS + (p.y - SY);
  const total = SX - SOURCE[0] + 2 * BRAS + (ECRAN - SY);
  const u = s - ((t * 150) % (total + 80)) + 40;
  return [0, 0, 1 + 0.75 * Math.exp(-(u * u) / 120), 1];
};
