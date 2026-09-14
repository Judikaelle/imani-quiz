/**
 * Boucler un morceau du reveal.
 *
 * Régler une animation de trois cents millisecondes en relançant la scène
 * depuis le début à chaque essai, c'est attendre douze secondes pour en
 * regarder une demie. On la revoit trois fois, on doute, on relance. Le
 * jugement porte alors sur le souvenir plutôt que sur ce qu'on voit.
 *
 * D'où la boucle : on marque le passage, il se rejoue sans fin, et le curseur
 * qu'on tourne pendant ce temps-là se juge immédiatement. C'est la seule façon
 * d'apprécier une durée — la comparer à elle-même, à deux secondes d'écart.
 *
 * Tout ici est pur : la boucle est un intervalle, l'avance est une décision.
 * Ce qui relève de l'horloge reste dans le composant.
 */

/** Un passage à rejouer, en millisecondes depuis le début du scénario. */
export interface Boucle {
  debut: number;
  fin: number;
}

/**
 * La boucle ramenée dans le scénario courant, ou rien.
 *
 * Le scénario change sous la boucle — on passe à la question suivante, on
 * raccourcit un temps — et un intervalle qui déborde ferait tourner la lecture
 * dans le vide, hors de la scène. Une boucle qui ne garde pas au moins un
 * dixième de seconde disparaît : elle n'est plus un passage, c'est un point.
 */
export function bornerBoucle(boucle: Boucle | null, total: number): Boucle | null {
  if (!boucle) return null;
  const debut = Math.max(0, Math.min(boucle.debut, total));
  const fin = Math.max(0, Math.min(boucle.fin, total));
  const [a, b] = debut <= fin ? [debut, fin] : [fin, debut];
  return b - a >= 100 ? { debut: a, fin: b } : null;
}

/**
 * Où la lecture se trouve après `ecoule` millisecondes, et si elle continue.
 *
 * Trois cas, et le troisième est celui qui compte : sans boucle on s'arrête à
 * la fin ; avec une boucle on revient à son début ; et si le curseur était
 * DEHORS quand la boucle s'est posée, on l'y ramène plutôt que de le laisser
 * courir jusqu'au bout — c'est ce qu'on veut en marquant un passage pendant
 * que la scène tourne.
 */
export function avancerDansLaBoucle(
  t: number,
  ecoule: number,
  total: number,
  boucle: Boucle | null,
): { t: number; continue: boolean } {
  const suivant = t + ecoule;
  if (!boucle) {
    return suivant >= total ? { t: total, continue: false } : { t: suivant, continue: true };
  }
  if (suivant >= boucle.fin || suivant < boucle.debut) return { t: boucle.debut, continue: true };
  return { t: suivant, continue: true };
}

/**
 * Le temps du scénario qui contient cet instant, pris comme boucle.
 *
 * C'est le geste le plus fréquent : on veut revoir CE passage, celui qui porte
 * le nom qu'on lit sous le doigt, et non un intervalle qu'on aurait à tracer
 * au pixel près.
 */
export function boucleDuTemps(bornes: readonly number[], total: number, ms: number): Boucle | null {
  for (let i = 0; i < bornes.length - 1; i++) {
    if (ms >= bornes[i] && ms < bornes[i + 1]) return { debut: bornes[i], fin: bornes[i + 1] };
  }
  // Au-delà de la dernière borne : le dernier temps, qui est celui qu'on
  // regarde quand on lâche le curseur tout à droite.
  const avantDerniere = bornes[bornes.length - 2];
  return avantDerniere === undefined ? null : { debut: avantDerniere, fin: total };
}

/**
 * Le bord de temps le plus proche, si le geste passe assez près.
 *
 * Une boucle tracée à la main tombe à douze millisecondes d'un bord, et rejoue
 * alors la fin du temps précédent — un scintillement qu'on met dix minutes à
 * attribuer au réglage plutôt qu'au geste. L'aimant colle aux bords, et lâche
 * dès qu'on vise franchement au milieu.
 */
export function aimanter(ms: number, bornes: readonly number[], tolerance: number): number {
  let meilleur = ms;
  let ecart = tolerance;
  for (const b of bornes) {
    const d = Math.abs(b - ms);
    if (d <= ecart) {
      ecart = d;
      meilleur = b;
    }
  }
  return meilleur;
}
