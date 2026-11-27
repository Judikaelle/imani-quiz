/* 5980f8a7-8be9-4b4f-ac5c-0061df29f2f7 — Comment appelle-t-on le tissu conjonctif fibreux qui relie un muscle à un os ? → Le tendon. Un coude : le ligament lie l'os du bras à celui de l'avant-bras ; le muscle, lui, ne touche pas l'os, et ce sont ses tendons, en rose, qui l'y accrochent. */
import { distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "tendonbiceps";

// Les deux os : le bras, horizontal, et l'avant-bras, qui remonte.
const BRAS = { a: [42, 150], b: [168, 150], ra: 12, rb: 12, e: 6.5 };
const AVANT = { a: [200, 152], b: [328, 102], ra: 11, rb: 8, e: 5.5 };
type Os = typeof BRAS;
const dansOs = (o: Os) => (x: number, y: number) =>
  distSeg(x, y, o.a, o.b) <= o.e || Math.hypot(x - o.a[0], y - o.a[1]) <= o.ra || Math.hypot(x - o.b[0], y - o.b[1]) <= o.rb;
// Le muscle : un fuseau posé au-dessus du bras.
const M0 = 64, M1 = 160, MY = 122, MH = 17;
const dansMuscle = (x: number, y: number) => {
  const u = (x - M0) / (M1 - M0);
  return u > 0 && u < 1 && Math.abs(y - MY) <= MH * Math.sin(Math.PI * u) ** 0.75;
};
// Les deux tendons : de chaque bout du muscle jusqu'à un os.
const TENDONS: [number, number][][] = [
  [[M0 + 2, MY], [50, 137]],
  [[M1 - 2, MY], [226, 137]],
];

function os(P: Pinceau, o: Os) {
  const dedans = dansOs(o);
  P.semer(dedans, [o.a[0] - 14, Math.min(o.a[1], o.b[1]) - 14, o.b[0] + 14, Math.max(o.a[1], o.b[1]) + 14], {
    d: 1.5,
    r: 0.75,
    c: "gris",
    proba: (x, y) => (!dedans(x + 2.2, y) || !dedans(x - 2.2, y) || !dedans(x, y + 2.2) || !dedans(x, y - 2.2) ? 1 : 0.22),
    t: (x) => (0.3 * (x - o.a[0])) / (o.b[0] - o.a[0]),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : rien, les os suffisent à dire où l'on est.
  P.etape("souffle");
  os(P, BRAS);
  os(P, AVANT);
  // Le ligament : d'un os à l'autre, sous le coude.
  P.etape("goutte");
  P.semer((x, y) => distSeg(x, y, [170, 161], [199, 163]) <= 3.6, [164, 155, 205, 169], { d: 1.15, r: 0.75, c: "encre", t: (x) => (0.25 * (x - 164)) / 41 });
  P.texte(185, 186, "ligament", { police: "sans", gras: true, taille: 15, c: "encre" });
  // Le muscle, au-dessus, qui ne touche pas l'os.
  P.etape("souffle");
  P.semer(dansMuscle, [M0, MY - MH, M1, MY + MH], {
    d: 1.45,
    r: 0.75,
    c: "rouge",
    proba: (x, y) => (!dansMuscle(x, y - 2.3) || !dansMuscle(x, y + 2.3) ? 1 : (Math.round(y) % 5 === 0 ? 0.7 : 0.15)),
    t: (x) => (0.3 * Math.abs(x - 112)) / 48,
  });
  // Les tendons, cordes tendues, l'accrochent aux os.
  P.etape("carillon");
  TENDONS.forEach(([a, b]) => {
    P.semer((x, y) => distSeg(x, y, a, b) <= 2.1, [Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3, Math.max(a[0], b[0]) + 3, Math.max(a[1], b[1]) + 3], {
      d: 1.05,
      r: 0.8,
      c: "rose",
      t: (x) => (0.25 * Math.abs(x - a[0])) / Math.max(1, Math.abs(b[0] - a[0])),
    });
  });
  P.texte(222, 112, "tendon", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le muscle se contracte — plus court, plus épais — et l'effort court le long du tendon jusqu'à l'os.
export const vie: Vie = (p, _i, t) => {
  const s = 0.02 * Math.max(0, Math.sin(t * 1.8));
  if (p.e === 3) return [-(p.x - 112) * s, (p.y - MY) * 1.6 * s, 1, 1];
  if (p.e === 4 && p.x > 120) {
    const u = p.x - (M1 + ((t * 45) % 90) - 10);
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 50), 1];
  }
  return [0, 0, 1, 1];
};
