/* 45e2016c-a426-4ea7-833e-e07a6f5c8ba9 — Quel mathématicien britannique, pionnier de l'informatique, condamné en 1952 pour homosexualité, a reçu une grâce royale posthume en 2013 ? → Alan Turing. Une case par année, rangées par décennies, de la condamnation de 1952 à la grâce de 2013 : les trois premières pleines jusqu'à la mort de 1954, toutes les autres vides, et la dernière en rose, une couronne à côté. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "turinggrace";

// Une rangée par décennie (1950 à 2010), une colonne par unité.
const X0 = 74, PAS = 22, COTE = 15, Y0 = 26, RANG = 30;
const ANS = Array.from({ length: 2013 - 1952 + 1 }, (_, k) => 1952 + k);
const caseDe = (an: number): [number, number] => [X0 + (an % 10) * PAS, Y0 + (Math.floor(an / 10) - 195) * RANG];

export const dessin: Dessin = (P) => {
  // Le décor : un trait sous chaque décennie, comme les lignes d'un registre.
  for (let r = 0; r < 7; r++) P.ligne(X0 - 4, Y0 + r * RANG + COTE + 4, X0 + 9 * PAS + COTE + 4, Y0 + r * RANG + COTE + 4, { pas: 3.4, r: 0.5, c: "pale" });
  // Une case par année : pleines tant qu'Alan Turing vit, vides ensuite.
  ANS.forEach((an) => {
    const fin = an === 2013;
    const vie = an <= 1954;
    P.etape(fin ? "carillon" : vie ? "goutte" : "tic");
    const [x, y] = caseDe(an);
    if (fin) {
      aplat(P, rect(x, y, x + COTE, y + COTE), "rose", { d: 1.2, fond: 0.5, bord: 2 });
      // La couronne de la grâce royale, à côté de sa case.
      const cx = x + COTE + 17, b = y + COTE;
      aplat(P, [[cx - 10, b], [cx - 11, b - 13], [cx - 5, b - 6], [cx, b - 16], [cx + 5, b - 6], [cx + 11, b - 13], [cx + 10, b]], "rose", { d: 1, fond: 0.6, bord: 1.5 });
      P.texte(x + COTE + 34, y + COTE, "2013", { aligne: "left", police: "titre", taille: 22, c: "rose" });
    } else if (vie) {
      aplat(P, rect(x, y, x + COTE, y + COTE), "encre", { d: 1.2, fond: 0.55, bord: 2 });
      if (an === 1952) P.texte(x - 8, y + COTE, "1952", { aligne: "right", police: "titre", taille: 22, c: "encre" });
    } else P.trace(rect(x, y, x + COTE, y + COTE), { ferme: true, pas: 2.2, r: 0.7, c: "gris", t0: 0, t1: 0.05 });
  });
};

// Une lueur court d'année en année, de 1952 à 2013 ; la couronne bat doucement.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, 0, 1 + 0.22 * Math.max(0, Math.sin(t * 2.4)) ** 4, 1];
  if (p.e === 0) return [0, 0, 1, 1];
  const k = p.e - 1;
  const u = k - ((t * 9) % (ANS.length + 8));
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 2), 1];
};
