"use client";

import { vieDe, vieDeTexteDe } from "@/lib/dessins/catalogue";
import { HAUTEUR, LARGEUR, type Son } from "@/lib/dessins/planche";
import { plancheDe } from "@/lib/dessins/par-question";
import { caler, famillesDe, rendre } from "@/lib/dessins/rendu";

/**
 * Le dessin du mot de la fin, peint sur sa toile À L'HEURE DE LA SCÈNE.
 *
 * Il n'a pas d'horloge à lui : la trappe lui donne, à chaque image, le temps
 * écoulé depuis son premier point (`T`, en secondes). Un onglet rouvert en
 * pleine scène le reprend donc où il en est, comme le reste de la trappe, et
 * un écran qui change de taille le recale sans le relancer.
 *
 * Chaque élément important qui éclôt sonne — le dernier atteint de l'image,
 * pour qu'un saut d'horloge ne déverse pas cent sons d'un coup.
 */
export function dessinateurDe(
  toile: HTMLCanvasElement,
  nom: string,
  sonner: ((son: Son, i: number) => void) | null,
  /** Faux sous mouvement réduit : le dessin se pose, puis ne bouge plus. */
  vivant = true,
): { peindre: (T: number) => void; fermer: () => void } {
  const ctx = toile.getContext("2d");
  const pl = plancheDe(nom);
  const familles = famillesDe(toile);
  const vie = vieDe(nom);
  const vieDeTexte = vieDeTexteDe(nom);
  const vivantA = (T: number) => (vivant ? { vie, vieDeTexte, t: T } : undefined);
  let prochaine = 1;
  let dernierT: number | null = null;
  let fini = false;
  // Une toile neuve fait 300 × 150 : on la cale à sa vraie taille avant sa première image.
  let calee = false;
  /** La prochaine étape à sonner, pour un dessin rendu à l'instant T sans rien sonner. */
  const suivanteA = (T: number) => {
    let k = 1;
    while (k < pl.etapes.length && pl.etapes[k].t <= T) k++;
    return k;
  };

  const peindre = (T: number) => {
    if (!ctx) return;
    if (!calee && toile.clientWidth) {
      caler(toile, ctx);
      calee = true;
    }
    // On revient en arrière (une scène rejouée) : les sons se redisent.
    if (dernierT !== null && T < dernierT) prochaine = 1;
    dernierT = T;
    let atteinte = 0;
    while (prochaine < pl.etapes.length && pl.etapes[prochaine].t <= T) atteinte = prochaine++;
    const son = atteinte ? pl.etapes[atteinte].son : null;
    if (son && sonner && T < pl.fin) sonner(son, atteinte - 1);
    if (T >= pl.fin) {
      // Posé : il continue de vivre ; sans vie, une dernière image entière, puis plus rien à peindre.
      if (vivant) rendre(ctx, pl, familles, undefined, vivantA(T));
      else if (!fini) rendre(ctx, pl, familles);
      fini = true;
      return;
    }
    fini = false;
    if (T <= 0) ctx.clearRect(0, 0, LARGEUR, HAUTEUR);
    else rendre(ctx, pl, familles, T, vivantA(T));
  };

  // Un écran qui change de taille : la toile se recale, et le dessin se repeint où il en était.
  const observateur = new ResizeObserver(() => {
    if (!ctx || !toile.clientWidth) return;
    caler(toile, ctx);
    calee = true;
    if (dernierT !== null) {
      // Repeint où il en était, sans redire les sons de ce qui est déjà là.
      fini = false;
      prochaine = suivanteA(dernierT);
      peindre(dernierT);
    }
  });
  observateur.observe(toile);

  return { peindre, fermer: () => observateur.disconnect() };
}
