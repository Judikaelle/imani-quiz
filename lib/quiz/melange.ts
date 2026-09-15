/**
 * Fisher-Yates, à un seul endroit.
 *
 * Il était écrit trois fois : dans les requêtes du corpus, dans la salle de
 * duel pour l'ordre des propositions, et dans le lecteur de musique pour
 * l'ordre des pistes. Les deux copies clientes existaient pour une raison —
 * `lib/quiz/queries.ts` entraîne la couche base de données dans le paquet du
 * navigateur — et la raison tenait au VOISINAGE, pas à la fonction. Sortie
 * dans son propre fichier, elle n'entraîne rien.
 */
export function melange<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
