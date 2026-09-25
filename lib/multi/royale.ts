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

export interface JoueurRoyale {
  username: string;
  vies: number;
  abandonne: boolean;
}

/**
 * Éliminé, c'est-à-dire : plus de vie, mais toujours là.
 *
 * À ne pas confondre avec parti (`abandonne`), qui est presque l'inverse :
 * l'éliminé continue de regarder la partie, le parti a fermé l'onglet. C'est
 * la distinction qui rend le mode jouable à cinquante — on tombe tôt, et on
 * reste.
 */
export function estElimine(j: JoueurRoyale): boolean {
  return !j.abandonne && j.vies <= 0;
}

/** Qui est encore en lice : ni parti, ni à court de vies. */
export function survivants(joueurs: JoueurRoyale[]): string[] {
  return joueurs.filter((j) => !j.abandonne && j.vies > 0).map((j) => j.username);
}
