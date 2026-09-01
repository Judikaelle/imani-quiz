/**
 * La série en cours, à un instant donné du projecteur.
 *
 * Le barème la calcule au fil des questions (voir scorePlayer), mais il ne la
 * garde que dans le décompte d'une question précise. Le projecteur, lui, doit
 * pouvoir l'afficher en permanence — un macaron qui ne paraît qu'à l'instant
 * où il rapporte des points ne se suit pas d'une question à l'autre, et c'est
 * précisément ce qu'on veut suivre.
 */
export function serieALaQuestion(corrects: (boolean | null)[], jusqua: number): number {
  let serie = 0;
  for (let i = Math.min(jusqua, corrects.length - 1); i >= 0; i--) {
    if (corrects[i] !== true) break;
    serie++;
  }
  return serie;
}
