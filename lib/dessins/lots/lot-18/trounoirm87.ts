/* 4028deab-136d-4af1-bccd-904e84c85c09 — En avril 2019, une collaboration internationale reliant des radiotélescopes du monde entier publie la première image directe de quoi ? → Un trou noir supermassif, au centre de la galaxie M87. L'image elle-même : l'ombre sombre du trou noir, puis l'anneau lumineux du disque d'accrétion qui l'entoure, plus vif en bas. */
import { dist, lueur, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "trounoirm87";

const CX = 180, CY = 108;
const OMBRE = 40, PIC = 52, LARGE = 9;
// L'angle depuis le centre : en bas (y vers le bas), sin > 0.
const ang = (x: number, y: number) => Math.atan2(y - CY, x - CX);
// L'anneau est plus vif en bas, comme sur l'image de 2019.
const eclat = (x: number, y: number) => 0.5 + 0.5 * Math.max(0, Math.sin(ang(x, y)));

export const dessin: Dessin = (P) => {
  // Le décor : un halo très pâle, le cadre de l'image.
  P.cercle(CX, CY, 92, { pas: 3.4, r: 0.55, c: "pale" });
  // L'ombre du trou noir : un disque sombre, serré au bord.
  P.etape("souffle");
  P.disque(CX, CY, OMBRE, {
    d: 1.5,
    r: (x, y) => 0.75 + 0.25 * (dist(x, y, CX, CY) / OMBRE),
    c: () => (P.rng() < 0.12 ? "indigo" : "encre"),
    proba: (x, y) => 0.8 + 0.2 * (dist(x, y, CX, CY) / OMBRE) ** 3,
    t: (x, y) => (0.25 * dist(x, y, CX, CY)) / OMBRE,
  });
  // L'anneau de lumière se pose tout autour.
  P.etape("souffle");
  P.semer(
    (x, y) => {
      const d = dist(x, y, CX, CY);
      return d > OMBRE + 2 && d < PIC + 3 * LARGE;
    },
    [CX - 82, CY - 82, CX + 82, CY + 82],
    {
      d: 1.25,
      r: (x, y) => 0.5 + 0.55 * Math.exp(-(((dist(x, y, CX, CY) - PIC) / LARGE) ** 2)) * eclat(x, y),
      c: (x, y) => (Math.abs(dist(x, y, CX, CY) - PIC) < LARGE * 0.7 ? "orange" : "rouge"),
      proba: (x, y) => Math.exp(-(((dist(x, y, CX, CY) - PIC) / LARGE) ** 2)) * (0.35 + 0.65 * eclat(x, y)),
      t: (x, y) => (0.35 * ((ang(x, y) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI))) / (2 * Math.PI),
    },
  );
  P.texte(CX, 222, "2019", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Le croissant le plus vif, en bas, et le nom du trou noir.
  P.etape("carillon");
  P.semer(
    (x, y) => Math.abs(dist(x, y, CX, CY) - PIC) < 6 && y > CY + 10,
    [CX - PIC - 6, CY + 10, CX + PIC + 6, CY + PIC + 6],
    { d: 1.35, r: 1, c: "jaune", proba: (x, y) => Math.max(0, Math.sin(ang(x, y))) ** 1.2, t: (x) => (0.25 * Math.abs(x - CX)) / PIC },
  );
  P.texte(CX + 112, CY - 64, "M87*", { police: "titre", taille: 26, c: "rose" });
};

// La matière tourne autour de l'ombre : une lueur fait le tour de l'anneau ; l'ombre reste noire.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2) return [0, 0, 1, 1];
  return [0, 0, lueur(p, CX, CY, t, 0.18, 0.6), 1];
};
