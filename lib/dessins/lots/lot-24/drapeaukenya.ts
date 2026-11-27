/* 56398514-653d-4ab9-94ed-bd149b9c78ac — Quel pays correspond à ce drapeau ? → Le Kenya. Le drapeau à ses proportions (2 sur 3, bandes 6-1-4-1-6) : noir, rouge et vert liserés de blanc, puis les deux lances croisées et, au carillon, le bouclier massaï, avec 1963. */
import { distSeg, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drapeaukenya";

// 270 × 180 : 2 sur 3. Dix-huit unités de haut, de 10 px.
const X0 = 45, X1 = 315, Y0 = 26;
const yU = (u: number) => Y0 + u * 10;
const CX = 180, CY = yU(9);
// Le bouclier, une amande dressée.
const HB = 74, LB = 30;
const demi = (y: number) => {
  const v = (y - CY) / HB;
  return Math.abs(v) >= 1 ? 0 : LB * (1 - v * v) ** 0.7;
};
const dansBouclier = (x: number, y: number) => Math.abs(x - CX) <= demi(y);
// Les deux lances, croisées derrière le bouclier, fer en haut.
const LANCES: [[number, number], [number, number]][] = [
  [[108, Y0 + 12], [252, yU(18) - 10]],
  [[252, Y0 + 12], [108, yU(18) - 10]],
];
const largeLance = 2.6;
const dansLance = (x: number, y: number) => LANCES.some(([a, b]) => distSeg(x, y, a, b) <= largeLance + 1.2);

const bande = (u0: number, u1: number) => (x: number, y: number) =>
  x >= X0 && x <= X1 && y >= yU(u0) && y <= yU(u1) && !dansBouclier(x, y) && !(dansLance(x, y) && Math.abs(x - CX) > 4);

export const dessin: Dessin = (P) => {
  // Le décor : le bord du drapeau, pour que le blanc se lise.
  P.trace([[X0, Y0], [X1, Y0], [X1, yU(18)], [X0, yU(18)]], { ferme: true, pas: 3.2, r: 0.55, c: "pale" });
  // Les trois bandes : noir, rouge, vert — et entre elles, le blanc.
  for (const [u0, u1, c] of [[0, 6, "encre"], [7, 11, "rouge"], [12, 18, "vert"]] as const) {
    P.etape("souffle");
    forme(P, bande(u0, u1), [X0, yU(u0), X1, yU(u1)], c, { d: 1.6, r: 0.75, fond: 0.55, e: 2, t: (x) => (0.25 * (x - X0)) / (X1 - X0) });
  }
  // Les deux lances : une hampe blanche bordée, et son fer.
  LANCES.forEach(([a, b]) => {
    P.etape("goutte");
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const L = Math.hypot(dx, dy);
    const [nx, ny] = [-dy / L, dx / L];
    // La hampe passe derrière le bouclier : rien ne se pose dedans.
    for (const s of [-1, 1])
      for (let l = 14; l <= L; l += 1.6) {
        const [x, y] = [a[0] + (l * dx) / L + s * largeLance * nx, a[1] + (l * dy) / L + s * largeLance * ny];
        if (Math.abs(x - CX) > demi(y) + 1.5) P.point(x, y, 0.55, "gris", (0.2 * l) / L);
      }
    // Le fer, en feuille, au bout du haut.
    const tip: [number, number] = [a[0] - 6 * (dx / L), a[1] - 6 * (dy / L)];
    const mid = (k: number, s: number): [number, number] => [a[0] + k * (dx / L) + s * 5 * nx, a[1] + k * (dy / L) + s * 5 * ny];
    P.trace([tip, mid(6, 1), [a[0] + 14 * (dx / L) + largeLance * nx, a[1] + 14 * (dy / L) + largeLance * ny]], { pas: 1.4, r: 0.6, c: "gris" });
    P.trace([tip, mid(6, -1), [a[0] + 14 * (dx / L) - largeLance * nx, a[1] + 14 * (dy / L) - largeLance * ny]], { pas: 1.4, r: 0.6, c: "gris" });
  });
  // Le bouclier massaï : les côtés noirs, le cœur rouge, un fil blanc entre les deux, et l'amande blanche au centre.
  P.etape("carillon");
  P.semer(dansBouclier, [CX - LB, CY - HB, CX + LB, CY + HB], {
    d: 1.25,
    r: 0.75,
    c: (x, y) => (Math.abs(x - CX) > 0.68 * demi(y) || demi(y) < 9 ? "encre" : "rouge"),
    proba: (x, y) => {
      const w = demi(y), q = Math.abs(x - CX);
      if (w < 0.5) return 1;
      if (q > 0.56 * w && q < 0.68 * w && w >= 9) return 0; // le fil blanc
      const v = (y - CY) / 26;
      if (Math.abs(v) < 1 && q < 6 * (1 - v * v) ** 0.8) return 0; // l'amande blanche
      return 1;
    },
    t: (_x, y) => (0.25 * Math.abs(y - CY)) / HB,
  });
  P.texte(CX, 228, "1963", { police: "titre", taille: 20, c: "rose" });
};

// Le drapeau flotte, tenu à la hampe : immobile à gauche, de plus en plus ample vers la droite.
export const vie: Vie = (p, _i, t) => {
  const u = Math.max(0, (p.x - X0) / (X1 - X0));
  return [0, 3 * u * Math.sin(t * 2 - p.x * 0.035), 1, 1];
};
