/* df45a498-4ed3-4691-bed7-ebcadf681255 — Quel est le nom du fluide clair qui entoure et amortit le cerveau et la moelle épinière ? → Le liquide céphalo-rachidien. Le crâne et la colonne, de face ; le cerveau et la moelle s'y posent, puis le liquide les entoure tous deux, de la tête au bas du dos. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "anatolcr";

const CX = 150, CY = 72;
// Le crâne (paroi entre l'ellipse intérieure et l'extérieure), le cerveau dedans.
const CRANE_EXT = { rx: 80, ry: 58 }, CRANE_INT = { rx: 71, ry: 50 }, CERVEAU = { rx: 60, ry: 40 };
const dansEllipse = (x: number, y: number, e: { rx: number; ry: number }, cy = CY) => ((x - CX) / e.rx) ** 2 + ((y - cy) / e.ry) ** 2 <= 1;
// Le canal de la colonne, et la moelle dedans.
const CANAL = 12, MOELLE = 5, BAS = 226;
// Le cerveau : un contour bosselé, et la scissure entre les deux hémisphères.
const BOSSE = (x: number, y: number) => 1 + 0.035 * Math.sin(16 * Math.atan2(y - CY + 4, x - CX));
const DANS_CERVEAU = (x: number, y: number) =>
  ((x - CX) / CERVEAU.rx) ** 2 + ((y - CY + 4) / CERVEAU.ry) ** 2 <= (BOSSE(x, y) * 0.97) ** 2 && !(Math.abs(x - CX) < 1.2 && y < CY + 20);
const DANS_MOELLE = (x: number, y: number) => y >= CY + 28 && y <= BAS - 8 && Math.abs(x - CX) <= MOELLE * (y > BAS - 24 ? (BAS - 8 - y) / 16 : 1);
const DANS_LIQUIDE = (x: number, y: number) => {
  if (DANS_CERVEAU(x, y) || DANS_MOELLE(x, y) || Math.abs(x - CX) < 1.2) return false;
  if (dansEllipse(x, y, CRANE_INT)) return true;
  return y > CY + 30 && y <= BAS && Math.abs(x - CX) <= CANAL;
};
// Les vertèbres, de part et d'autre du canal.
const VERTEBRES = Array.from({ length: 7 }, (_, k) => 128 + k * 14);

export const dessin: Dessin = (P) => {
  // Le décor : rien qu'une ombre sous le menton, pour poser la tête.
  P.trace(Array.from({ length: 21 }, (_, k): [number, number] => { const a = Math.PI * (0.18 + 0.64 * (k / 20)); return [CX + 92 * Math.cos(a), CY + 64 * Math.sin(a)]; }), { pas: 3.4, r: 0.55, c: "pale" });
  // Le contenant : le crâne, ouvert en bas, et la colonne.
  P.etape("souffle");
  forme(P, (x, y) => dansEllipse(x, y, CRANE_EXT) && !dansEllipse(x, y, CRANE_INT) && !(y > CY && Math.abs(x - CX) < CANAL + 1), [CX - 80, CY - 58, CX + 80, CY + 58], "gris", { d: 1.3, r: 0.7, fond: 0.5, e: 1.4 });
  for (const y of VERTEBRES) for (const s of [-1, 1]) forme(P, (x, py) => Math.abs(py - y) <= 5 && s * (x - CX) >= CANAL + 1 && s * (x - CX) <= CANAL + 20, [CX - CANAL - 21, y - 6, CX + CANAL + 21, y + 6], "gris", { d: 1.3, r: 0.7, fond: 0.45, e: 1.3 });
  // Le cerveau, ses deux hémisphères et leurs plis.
  P.etape("souffle");
  forme(P, DANS_CERVEAU, [CX - 60, CY - 44, CX + 60, CY + 36], "encre", { d: 1.4, r: 0.65, fond: 0.12 });
  // Les plis : dans chaque hémisphère, des sillons qui ondulent en suivant le contour.
  for (const s of [-1, 1])
    for (const [k, e] of [0.78, 0.55, 0.32].entries()) {
      const pts = Array.from({ length: 70 }, (_, j): [number, number] => {
        const a = -Math.PI / 2 + s * (0.12 + (Math.PI * 0.82 * j) / 69);
        const w = e + 0.07 * Math.sin(j * 0.42 + k * 2);
        return [CX + CERVEAU.rx * w * Math.cos(a), CY - 4 + CERVEAU.ry * w * Math.sin(a)];
      });
      P.trace(pts, { pas: 1.5, r: 0.55, c: "encre" });
    }
  // La moelle, qui descend du cerveau dans la colonne.
  P.etape("goutte");
  forme(P, DANS_MOELLE, [CX - MOELLE, CY + 28, CX + MOELLE, BAS - 8], "encre", { d: 1.2, r: 0.65, fond: 0.25, t: (_x, y) => (0.3 * (y - CY - 28)) / 120 });
  // La réponse : le liquide qui les entoure tous deux.
  P.etape("carillon");
  P.semer(DANS_LIQUIDE, [CX - 72, CY - 52, CX + 72, BAS], { d: 1.75, r: 0.75, c: "bleu", t: (_x, y) => (0.4 * (y - CY + 52)) / (BAS - CY + 52) });
  P.texte(194, 160, "liquide", { police: "sans", gras: true, taille: 14, c: "bleu", aligne: "left" });
  P.texte(194, 177, "céphalo-rachidien", { police: "sans", gras: true, taille: 14, c: "bleu", aligne: "left" });
};

// Le liquide bat doucement de la tête vers le bas du dos ; le cerveau y flotte, amorti.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu", vies.vague({ axe: "y", v: 60, long: 240, ampl: 0.6, large: 200 })],
  [(p) => p.e === 2, (_p, _i, t) => [0, 1.1 * Math.sin(t * 1.3), 1, 1]],
);
