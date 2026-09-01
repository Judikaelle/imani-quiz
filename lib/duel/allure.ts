/**
 * L'allure d'un coureur, sur la course des temps de réponse du projecteur.
 *
 * Les cinq allures existent pour le suspense : à vitesse égale le meneur ne
 * changerait jamais, et une course dont on connaît l'issue au premier
 * cinquième n'est pas une course. L'un part en trombe et s'essouffle, l'autre
 * traîne et revient.
 *
 * Elles ont d'abord vécu en images-clés CSS. Elles sont ici parce que la
 * course affiche aussi un chrono qui monte pendant qu'on avance : il lui faut
 * la position à chaque image, ce qu'une animation CSS ne dit pas. Une seule
 * description, en JavaScript, plutôt que deux qui divergent.
 *
 * Le tirage est déterministe, et c'est la seule chose qui compte : le
 * projecteur tourne sur deux écrans à la fois, se met en pause, se rejoue. Un
 * tirage au hasard donnerait deux courses différentes aux deux joueurs, et une
 * autre à chaque retour en arrière.
 */

/** Points de passage : [part du temps écoulé, part du chemin parcouru]. */
const PROFILS = {
  /** Départ prudent, puis ça se lâche. */
  elan: [
    [0, 0],
    [0.18, 0.05],
    [0.38, 0.16],
    [0.58, 0.38],
    [0.76, 0.66],
    [0.9, 0.86],
    [1, 1],
  ],
  /** Part en trombe et s'essouffle. */
  sprint: [
    [0, 0],
    [0.14, 0.34],
    [0.28, 0.52],
    [0.48, 0.63],
    [0.7, 0.76],
    [0.88, 0.9],
    [1, 1],
  ],
  /** Avance par saccades, avec deux temps d'arrêt. */
  acoups: [
    [0, 0],
    [0.11, 0.17],
    [0.21, 0.19],
    [0.38, 0.44],
    [0.5, 0.46],
    [0.68, 0.71],
    [0.82, 0.74],
    [1, 1],
  ],
  /** Régulier, un palier, puis un sursaut. */
  sursaut: [
    [0, 0],
    [0.28, 0.29],
    [0.44, 0.3],
    [0.58, 0.6],
    [0.78, 0.76],
    [1, 1],
  ],
  /** Traîne longtemps et revient d'un coup. */
  traine: [
    [0, 0],
    [0.4, 0.11],
    [0.66, 0.27],
    [0.84, 0.56],
    [0.94, 0.82],
    [1, 1],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

export const ALLURES = Object.keys(PROFILS) as Allure[];
export type Allure = keyof typeof PROFILS;

export function allureDe(graine: string): Allure {
  let h = 0;
  for (let i = 0; i < graine.length; i++) h = (h * 31 + graine.charCodeAt(i)) | 0;
  return ALLURES[Math.abs(h) % ALLURES.length];
}

/**
 * Où en est le coureur, après la fraction `t` de sa course.
 *
 * Interpolation linéaire entre les points de passage : c'est la forme du
 * profil qui donne le rythme, pas une courbe de lissage — deux jambes de
 * pente différentes se voient, et c'est bien l'effet cherché.
 */
export function avancementSelon(allure: Allure, t: number): number {
  const points = PROFILS[allure];
  const x = Math.min(1, Math.max(0, t));
  for (let i = 1; i < points.length; i++) {
    const [t1, p1] = points[i];
    if (x > t1) continue;
    const [t0, p0] = points[i - 1];
    const largeur = t1 - t0;
    return largeur === 0 ? p1 : p0 + ((x - t0) / largeur) * (p1 - p0);
  }
  return 1;
}
