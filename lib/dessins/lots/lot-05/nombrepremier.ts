/* a43c3085-88d2-40e0-bbaf-fd9c44ce0e15 — Comment appelle-t-on un nombre entier supérieur à 1 qui n'est divisible que par 1 et par lui-même ? → Un nombre premier. Les entiers filent vers l'horizon ; les premiers s'y allument un à un, et la file ne s'arrête jamais : il y en a une infinité. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "nombrepremier";
const S = [26, 204] as const, F = [306, 62] as const, K = 0.915;
const f = (n: number) => K ** (n - 2);
const place = (n: number): [number, number] => [F[0] + (S[0] - F[0]) * f(n), F[1] + (S[1] - F[1]) * f(n)];
const premier = (n: number) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const L = Math.hypot(F[0] - S[0], F[1] - S[1]);
const NX = (S[1] - F[1]) / L, NY = -(F[0] - S[0]) / L; // la normale, vers le haut à gauche
const INF = [F[0] + 24, F[1] - 12] as const;
export const dessin: Dessin = (P) => {
  // Le décor : la file des entiers, de 2 jusqu'à se perdre.
  for (let n = 2; n <= 160; n++) if (!premier(n)) P.point(...place(n), 0.5 + 1.7 * f(n), "gris");
  // Les premiers jusqu'à 47, un par un.
  const nombres = Array.from({ length: 46 }, (_, k) => k + 2).filter(premier);
  nombres.forEach((n) => {
    P.etape("tic");
    const [x, y] = place(n);
    const R = 1.4 + 4.2 * f(n);
    P.disque(x, y, R, { d: Math.max(0.7, R / 3.2), r: Math.max(0.45, R / 4.5), c: "rose", essais: 30 });
    P.cercle(x, y, R, { pas: Math.max(0.8, R / 3), r: Math.max(0.4, R / 5), c: "rose" });
    const taille = 9 + 13 * f(n);
    if (n <= 13) P.texte(x + NX * (R + 10 + 6 * f(n)), y + NY * (R + 10 + 6 * f(n)) + taille * 0.35, String(n), { police: "sans", gras: true, taille, c: "encre" });
  });
  // … et la file continue sans fin.
  P.etape("carillon");
  for (let n = 49; n <= 160; n++) if (premier(n)) P.point(...place(n), 0.5 + 2 * f(n), "rose", 0.003 * (n - 49));
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * 2 * Math.PI, q = 1 + Math.sin(a) ** 2;
    P.point(INF[0] + (17 * Math.cos(a)) / q, INF[1] + (17 * Math.sin(a) * Math.cos(a)) / q, 1.25, "rose", 0.12 + k * 0.004);
  }
};
// Une lueur court le long de la file, vers l'horizon, et ne revient jamais au même endroit.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose", v: 70, long: 340, ampl: 0.9, large: 220 });
