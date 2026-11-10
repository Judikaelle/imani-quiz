import type { Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import { ECLOSION, HAUTEUR, LARGEUR, type Couleur, type Planche, type Police } from "@/lib/dessins/planche";

/**
 * Peindre une planche sur une toile : sans `T`, le dessin entier ; avec `T`
 * (secondes depuis le début de sa révélation), ce qui est déjà semé — chaque
 * point éclôt avec un léger rebond, chaque texte se lève en fondu.
 *
 * Porté de la maquette « Le mot de la fin dessiné », sur le blanc de la bulle.
 */

/** Les couleurs du dessin sur le blanc de la bulle. */
const POINTS: Record<Couleur, string> = {
  encre: "#2b0f52",
  rose: "#ff5fa8",
  bleu: "#1fb8de",
  jaune: "#ffc63d",
  vert: "#2ecc7e",
  gris: "#9b8bb8",
  pale: "#ddd3ea",
  orange: "#ff9d4d",
  rouge: "#ff5a63",
  indigo: "#5b5fd6",
  violet: "#a46bff",
};
/** Le texte, plus soutenu que les points : il doit se lire sur le blanc. */
const TEXTES: Record<Couleur, string> = { ...POINTS, gris: "#6b5a8a", rose: "#d13a80" };
const FOND = "#ffffff";

/**
 * Les familles des polices du jeu, telles que next/font les a nommées.
 *
 * Une toile ne lit pas les variables CSS : `ctx.font = "var(--font-sans)"`
 * est refusé sans un mot, et le texte retombe dans la police par défaut. On
 * les résout donc une fois, sur l'élément.
 */
export interface Familles {
  sans: string;
  mono: string;
  titre: string;
}

export function famillesDe(el: Element): Familles {
  const style = getComputedStyle(el);
  const lire = (nom: string, repli: string) => {
    const v = style.getPropertyValue(nom).trim();
    return v ? `${v}, ${repli}` : repli;
  };
  return {
    sans: lire("--font-geist-sans", "system-ui, sans-serif"),
    mono: lire("--font-geist-mono", "ui-monospace, monospace"),
    titre: lire("--font-display", "system-ui, sans-serif"),
  };
}

const police = (f: Familles, p: Police, t: number, g: boolean) =>
  p === "titre" ? `400 ${t * 1.05}px ${f.titre}` : p === "mono" ? `${g ? 700 : 500} ${t}px ${f.mono}` : `${g ? 800 : 500} ${t}px ${f.sans}`;

/** Le rebond d'un point qui éclôt (easeOutBack). */
const retour = (u: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2;
};

/** Cale la toile sur sa largeur affichée, en pixels réels, et met le dessin à l'échelle. */
export function caler(toile: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
  const w = toile.clientWidth;
  if (!w) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  toile.width = Math.round(w * dpr);
  toile.height = Math.round(((w * HAUTEUR) / LARGEUR) * dpr);
  ctx.setTransform(toile.width / LARGEUR, 0, 0, toile.height / HAUTEUR, 0, 0);
}

/**
 * Ce qui fait vivre un dessin posé (Tony, 27 octobre 2026 : « n'oublie pas
 * d'animer les dessins ») : son geste à lui (lib/dessins/catalogue.ts), à
 * l'horloge `t`, en secondes. Chaque point s'y met une fois éclos, en
 * douceur, et tous frémissent un peu, comme sur la feuille.
 */
export interface Vivant {
  vie: Vie;
  vieDeTexte: VieDeTexte | null;
  t: number;
}

const doux = (u: number) => Math.max(0, Math.min(1, u));

export function rendre(ctx: CanvasRenderingContext2D, pl: Planche, familles: Familles, T?: number, vivant?: Vivant): void {
  const fini = T === undefined;
  ctx.clearRect(0, 0, LARGEUR, HAUTEUR);
  for (let i = 0; i < pl.points.length; i++) {
    const p = pl.points[i];
    let s = 1;
    let a = 1;
    let x = p.x;
    let y = p.y;
    if (!fini) {
      const u = (T - p.t) / ECLOSION;
      if (u <= 0) continue;
      if (u < 1) {
        s = retour(u);
        a = Math.min(1, u * 2.2);
      }
    }
    if (vivant) {
      const amp = fini ? 1 : doux((T - p.t - ECLOSION) / 0.8);
      if (amp > 0) {
        const [dx, dy, ks, ka] = vivant.vie(p, i, vivant.t);
        x += (dx + 0.28 * Math.sin(vivant.t * 2.7 + i * 1.7)) * amp;
        y += (dy + 0.28 * Math.cos(vivant.t * 2.3 + i * 2.3)) * amp;
        s *= 1 + (ks - 1) * amp;
        a *= 1 + (ka - 1) * amp;
      }
    }
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = POINTS[p.c];
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.01, p.r * s), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  for (const tx of pl.textes) {
    let a = 1;
    if (!fini) {
      a = Math.max(0, Math.min(1, (T - tx.t) / 0.3));
      if (!a) continue;
    }
    const [dx, dy, sx, sy, rot = 0] = vivant?.vieDeTexte ? vivant.vieDeTexte(tx, vivant.t) : [0, 0, 1, 1, 0];
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(tx.x + dx, tx.y + dy);
    if (rot) ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.fillStyle = TEXTES[tx.c];
    ctx.font = police(familles, tx.police, tx.taille, tx.gras);
    ctx.textAlign = tx.aligne;
    // Un liseré couleur de carte détache le texte des points qu'il chevauche.
    ctx.strokeStyle = FOND;
    ctx.lineWidth = tx.police === "titre" ? 6 : 4;
    ctx.strokeText(tx.s, 0, 0);
    ctx.fillText(tx.s, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
