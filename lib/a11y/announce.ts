/**
 * Ce qu'il faut dire à voix haute pendant qu'une question tourne.
 *
 * Le temps restant n'est qu'une barre qui se vide : lisible d'un coup d'œil,
 * invisible autrement. Annoncer chaque seconde noierait le reste — la
 * question, les propositions — sous un décompte continu ; on ne parle donc
 * qu'aux moments qui changent une décision.
 */
export const SEUILS = [10, 5] as const;

/**
 * L'annonce due pour ce nombre de secondes restantes, ou null s'il n'y a rien
 * à dire. Les secondes sont arrondies vers le haut : « 10 secondes » se dit
 * pendant qu'il en reste encore un peu plus de neuf, pas après.
 */
export function timeAnnouncement(secondsLeft: number): string | null {
  if (secondsLeft <= 0) return "Temps écoulé.";
  for (const seuil of SEUILS) {
    if (secondsLeft === seuil) return `${seuil} secondes.`;
  }
  return null;
}
