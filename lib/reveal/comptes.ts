/**
 * Ce que le projecteur a le droit de compter, à l'instant où il le compte.
 *
 * Le tableau des scores donne des points, et des points pondérés par la mise :
 * 23 contre 21 ne dit pas qui a trouvé plus de réponses. Cette information-là
 * n'existait qu'à l'écran d'après, au récapitulatif — trente secondes trop
 * tard pour la question qu'on vient de voir.
 *
 * La règle est celle de lib/reveal/contexte.ts : on ne compte que ce qui est
 * DÉJÀ RÉVÉLÉ. Compter la question en cours avant que ses points soient donnés
 * reviendrait à dire qui a bon pendant que le projecteur fait durer.
 */

export interface CompteDesJustes {
  justes: number;
  /** Le dénominateur : les questions révélées, et elles seules. */
  sur: number;
}

/**
 * `corrects` est l'historique d'un côté, une case par question du duel — `null`
 * quand le joueur s'est tu, ce qui compte comme une question de plus et une
 * bonne réponse de moins.
 */
export function justesRevelees(
  corrects: readonly (boolean | null)[],
  index: number,
  pointsDonnes: boolean,
): CompteDesJustes {
  // Même soustraction que `jusqua` : la question en cours n'entre au compte
  // qu'une fois son décompte passé.
  const jusqua = pointsDonnes ? index : index - 1;
  const sur = Math.max(0, Math.min(jusqua + 1, corrects.length));
  let justes = 0;
  for (let i = 0; i < sur; i++) if (corrects[i] === true) justes += 1;
  return { justes, sur };
}
