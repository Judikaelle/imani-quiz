/* 2ca45bc8-d8f9-476c-bea1-247819f0098d — Quelle nation détient le record du plus grand nombre de titres au championnat du monde de curling masculin, avec 36 sacres ? → Le Canada. Trente-six pierres de curling posées une à une sur la glace, en quatre rangées de neuf : un titre mondial par pierre. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "curlingcanada";

const X0 = 52, DX = 32, RANGS = [92, 134, 176, 218];
const PIERRES: [number, number][] = Array.from({ length: 36 }, (_, k): [number, number] => [X0 + (k % 9) * DX, RANGS[Math.floor(k / 9)]]);

/** Une pierre de curling vue de côté, posée en (x, y) : le granit bombé, sa bande, la poignée en col de cygne. */
function pierre(P: Pinceau, x: number, y: number, fin: boolean) {
  const [RX, H] = [12.5, 14];
  const corps = (px: number, py: number) => {
    const u = (py - (y - H / 2)) / (H / 2);
    return Math.abs(u) <= 1 && Math.abs(px - x) <= RX - 3.6 * u * u;
  };
  const bande = (py: number) => Math.abs(py - (y - H / 2)) < 1.6;
  P.semer(corps, [x - RX, y - H, x + RX, y], {
    d: 1.1,
    r: (_px, py) => (bande(py) ? 0.75 : 0.62),
    c: (_px, py) => (bande(py) ? "encre" : "gris"),
    proba: (px, py) => (bande(py) || !corps(px + 1.8, py) || !corps(px - 1.8, py) || !corps(px, py + 1.8) || !corps(px, py - 1.8) ? 1 : 0.35),
    t0: 0,
    t1: 0.05,
  });
  // La poignée : le col monte du centre, puis la barre file vers l'avant.
  const c = fin ? "rose" : "rouge";
  P.trace([[x - 3, y - H], [x - 3, y - H - 4], [x, y - H - 6.5], [x + 10, y - H - 6.5]], { pas: 1.1, r: 0.85, c, t0: 0.04, t1: 0.08 });
}

export const dessin: Dessin = (P) => {
  // Le décor : la glace, sous chaque rangée.
  for (const y of RANGS) P.ligne(X0 - 20, y + 2, X0 + 8 * DX + 20, y + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // Trente-six titres, une pierre chacun.
  PIERRES.forEach(([x, y], k) => {
    const fin = k === 35;
    P.etape(fin ? "carillon" : "tic");
    pierre(P, x, y, fin);
    if (fin) {
      P.texte(X0 - 14, 38, "Canada", { aligne: "left", police: "sans", gras: true, taille: 20, c: "rouge" });
      P.texte(X0 + 8 * DX + 14, 38, "36", { aligne: "right", police: "titre", taille: 36, c: "rose" });
    }
  });
};

// Les pierres s'allument l'une après l'autre, comme on compterait les titres.
export const vie: Vie = vies.tour(PIERRES.map(([x, y]) => [x, y - 9]), { filtre: (p) => p.e > 0, v: 6, ampl: 1.35 });
