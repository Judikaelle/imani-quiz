/**
 * Le thème du menu qui suit celui qui vient de finir.
 *
 * Les thèmes sont des morceaux entiers, avec leur fin — la bande originale
 * sortira aussi en écoute, et un morceau ne s'y coupe pas en boucle. Le menu
 * n'en rejoue donc pas un : à la fin de chacun, il en tire un autre. Jamais le
 * même deux fois de suite, sauf quand il est seul.
 *
 * `actuel` à `null` pour le premier tirage. `hasard` se remplace dans les
 * tests.
 */
export function themeSuivant(
  themes: readonly string[],
  actuel: string | null,
  hasard: () => number = Math.random,
): string | null {
  const autres = themes.filter((t) => t !== actuel);
  const choix = autres.length ? autres : themes;
  return choix.length ? choix[Math.floor(hasard() * choix.length)] : null;
}
