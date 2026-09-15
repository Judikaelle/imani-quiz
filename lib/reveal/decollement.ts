/**
 * Ce qui identifie un sticker décollé.
 *
 * Le projecteur retenait le TITRE de la carte qu'on venait de décoller, pour
 * qu'elle ne revienne pas tant que sa fenêtre court. Mais un titre n'est pas
 * une identité : `titleFor` rend des chaînes fixes par scénario — « Personne »,
 * « Double faute », « Pari perdu », « Photo-finish » — et un duel de dix
 * questions en répète une dans 96 % des cas.
 *
 * Décoller un sticker à la deuxième question supprimait donc, presque à coup
 * sûr, un sticker plus tard dans la même partie : le joueur qui clique était
 * puni de cliquer, et rien à l'écran ne pouvait le lui apprendre.
 *
 * La question est ce qui manquait. Une carte appartient à sa question, et deux
 * questions ne partagent rien.
 */
export function cleDeDecollement(questionId: string, titre: string): string {
  return `${questionId} ${titre}`;
}
