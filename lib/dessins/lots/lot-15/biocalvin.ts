/* 82010b74-d3ca-4d16-8d20-f62a2c15dd6f — Dans quelle partie du chloroplaste se déroule le cycle de Calvin, par opposition aux réactions photochimiques qui se déroulent dans les thylakoïdes ? → Dans le stroma. Un chloroplaste en coupe : trois piles de thylakoïdes envoient leur ATP et leur NADPH dans le liquide qui les baigne, le stroma, où tourne le cycle de Calvin, en rose. */
import { dist, forme, rect, type Dessin, type Vie, vies } from "@/lib/dessins/pinceaux";
export const nom = "biocalvin";

const CX = 180, CY = 112, RX = 152, RY = 78;
const dansEllipse = (x: number, y: number, rx: number, ry: number) => ((x - CX) / rx) ** 2 + ((y - CY) / ry) ** 2 <= 1;
// Trois piles de cinq thylakoïdes.
const GRANA: [number, number][] = [[80, 90], [158, 146], [288, 104]];
const LARG = 40, H = 6, ECART = 4;
const thylakoides = (gx: number, gy: number) =>
  Array.from({ length: 5 }, (_, k) => {
    const y = gy - 2 * (H + ECART) + k * (H + ECART);
    return rect(gx - LARG / 2, y - H / 2, gx + LARG / 2, y + H / 2);
  });
const dansGranum = (x: number, y: number) => GRANA.some(([gx, gy]) => Math.abs(x - gx) < LARG / 2 + 4 && Math.abs(y - gy) < 2.5 * H + 2 * ECART + 4);
// Le cycle, au milieu du stroma.
const CYC: [number, number] = [214, 104], RC = 25;

export const dessin: Dessin = (P) => {
  // L'enveloppe : deux membranes.
  P.etape("souffle");
  for (const [rx, ry] of [[RX, RY], [RX - 6, RY - 6]])
    P.trace(Array.from({ length: 120 }, (_, k): [number, number] => [CX + rx * Math.cos((k * Math.PI) / 60), CY + ry * Math.sin((k * Math.PI) / 60)]), { ferme: true, pas: 2, r: 0.85, c: "vert", t0: 0, t1: 0.3 });
  // Trois piles de thylakoïdes.
  GRANA.forEach(([gx, gy], k) => {
    P.etape("goutte");
    for (const [x0, y0, x1, y1] of thylakoides(gx, gy).map((t) => [t[0][0], t[0][1], t[2][0], t[2][1]])) {
      const capsule = (x: number, y: number) => Math.abs(y - (y0 + y1) / 2) <= H / 2 && Math.abs(x - (x0 + x1) / 2) <= LARG / 2 - H / 2 + Math.sqrt(Math.max(0, (H / 2) ** 2 - (y - (y0 + y1) / 2) ** 2));
      forme(P, capsule, [x0 - 1, y0 - 1, x1 + 1, y1 + 1], "vert", { d: 1.05, r: 0.62, fond: 0.2, e: 1.1 });
    }
    if (k === 0) P.texte(86, 134, "thylakoïdes", { police: "sans", gras: true, taille: 13, c: "vert" });
  });
  // Leur ATP et leur NADPH partent vers le stroma.
  P.etape("goutte");
  for (const [gx, gy] of GRANA) {
    const a = Math.atan2(CYC[1] - gy, CYC[0] - gx);
    const d0 = 26, d1 = dist(gx, gy, CYC[0], CYC[1]) - RC - 6;
    for (let s = d0; s <= d1; s += 5) P.point(gx + s * Math.cos(a), gy + s * Math.sin(a), 1.1, "jaune", (0.3 * (s - d0)) / (d1 - d0));
  }
  // Le stroma : le liquide qui baigne les piles.
  P.etape("souffle");
  forme(P, (x, y) => dansEllipse(x, y, RX - 9, RY - 9) && !dansGranum(x, y) && dist(x, y, CYC[0], CYC[1]) > RC + 5, [CX - RX, CY - RY, CX + RX, CY + RY], "vert", { d: 6, r: 0.55, fond: 0.6, e: 0.1 });
  // Le cycle de Calvin, qui tourne dans le stroma.
  P.etape("carillon");
  const arc = Array.from({ length: 41 }, (_, k): [number, number] => {
    const a = -Math.PI / 2 + (k / 40) * 1.7 * Math.PI;
    return [CYC[0] + RC * Math.cos(a), CYC[1] + RC * Math.sin(a)];
  });
  P.trace(arc, { pas: 2, r: 1.15, c: "rose", t0: 0, t1: 0.3 });
  const [ax, ay] = arc[40];
  const fin = -Math.PI / 2 + 1.7 * Math.PI;
  const [tx, ty] = [-Math.sin(fin), Math.cos(fin)];
  for (const s of [-1, 1]) P.ligne(ax, ay, ax - 8 * tx + s * 5 * ty, ay - 8 * ty - s * 5 * tx, { pas: 1.6, r: 1, c: "rose" });
  P.texte(CYC[0], CYC[1] + RC + 16, "stroma", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le cycle tourne ; l'ATP et le NADPH avancent vers lui.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.tourne(CYC[0], CYC[1], { v: 0.5 })],
  [(p) => p.c === "jaune", (p, _i, t) => {
    const a = Math.atan2(CYC[1] - p.y, CYC[0] - p.x);
    const s = 2.5 * Math.sin(t * 2.2);
    return [s * Math.cos(a), s * Math.sin(a), 1, 1];
  }],
);
