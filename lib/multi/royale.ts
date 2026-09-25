/**
 * Les règles du Battle Royale, sans base ni horloge.
 *
 * Même convention que lib/multi/regles.ts, dont ce fichier est le voisin : ce
 * qui décide se teste sans monter une partie. Le mode ne change rien au
 * déroulé d'une question — c'est ce qui se passe ENTRE deux questions qui lui
 * appartient : une vie en moins, une élimination, et la fin quand il ne reste
 * qu'une personne.
 */

export interface ReponseDeTour {
  username: string;
  correct: boolean;
}

/**
 * Qui perd une vie à la fin de cette question.
 *
 * Une mauvaise réponse ou le silence coûtent la même chose — c'est la règle
 * annoncée aux joueurs, et elle n'a pas de demi-mesure.
 *
 * `actifs` est construit par l'appelant : il en a déjà retiré les partis et
 * les éliminés, qui n'ont plus de vie à perdre.
 */
export function perdentUneVie(actifs: string[], reponses: ReponseDeTour[]): string[] {
  return actifs.filter((u) => {
    const sienne = reponses.find((r) => r.username === u);
    return !sienne || !sienne.correct;
  });
}
