/* 5520392f-5b36-4a51-813d-d0074c69cd5a — Quel pilote a remporté neuf titres consécutifs de champion du monde des rallyes (WRC), de 2004 à 2012 ? → Sébastien Loeb. Une saison par colonne, de 2004 à 2025 : les neuf coupes de Loeb se suivent sans un trou, les neuf d'Ogier tombent en trois séries (2013-2018, 2020-2021, 2025). */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "rallyeloeb";

const AN0 = 2004, AN1 = 2025, X0 = 30, PAS = 300 / (AN1 - AN0);
const xDe = (an: number) => X0 + (an - AN0) * PAS;
const LOEB = { y: 104, ans: [2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012] };
const OGIER = { y: 174, ans: [2013, 2014, 2015, 2016, 2017, 2018, 2020, 2021, 2025] };

// Une coupe, posée sur sa saison : la vasque, le pied, le socle.
const COUPE = (x: number, y: number) => (px: number, py: number) => {
  const dx = Math.abs(px - x);
  if (py >= y - 19 && py <= y - 9) return dx <= 5.6 * Math.sqrt(Math.max(0, 1 - ((py - (y - 19)) / 10) ** 2));
  if (py > y - 9 && py <= y - 3) return dx <= 1.3;
  if (py > y - 3 && py <= y) return dx <= 4.2;
  return false;
};

export const dessin: Dessin = (P) => {
  // Le décor : une frise par pilote, un cran par saison — les trous se voient.
  for (const { y } of [LOEB, OGIER]) {
    P.ligne(X0 - 8, y + 4, xDe(AN1) + 8, y + 4, { pas: 3.4, r: 0.55, c: "pale" });
    for (let an = AN0; an <= AN1; an++) P.point(xDe(an), y + 4, 1.1, "gris");
  }
  // Les neuf titres de Loeb, d'affilée, puis les neuf d'Ogier.
  for (const [{ y, ans }, c] of [[LOEB, "encre"], [OGIER, "gris"]] as const)
    ans.forEach((an) => {
      P.etape("tic");
      const x = xDe(an);
      P.semer(COUPE(x, y), [x - 6, y - 20, x + 6, y + 1], { d: 1.05, r: 0.62, c, t0: 0, t1: 0.1 });
      if (c === "gris" && an === 2025) P.texte(xDe(2019), OGIER.y + 30, "Ogier", { police: "sans", gras: true, taille: 15, c: "gris" });
    });
  // La réponse : une seule série, sans un trou.
  P.etape("carillon");
  const [a, b] = [xDe(2004) - 6, xDe(2012) + 6], h = LOEB.y - 30;
  P.trace([[a, h + 5], [a, h], [b, h], [b, h + 5]], { pas: 1.8, r: 0.9, c: "rose", t0: 0, t1: 0.25 });
  P.texte((a + b) / 2, h - 12, "Loeb", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// Les coupes de Loeb s'allument l'une après l'autre, sans s'arrêter.
export const vie: Vie = vies.tour(LOEB.ans.map((an) => [xDe(an), LOEB.y - 10]), { filtre: (p) => p.c === "encre", v: 5, ampl: 1.45 });
