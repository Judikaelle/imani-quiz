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

/**
 * Décoller une carte n'en décolle QU'UNE.
 *
 * Le projecteur ne retenait qu'une seule carte à la fois. Sur la dernière
 * question, deux stickers coexistent — l'annonce « Dernière question ! » et le
 * verdict — et ils se partageaient cet unique emplacement : décoller le second
 * effaçait la mémoire du premier, dont la fenêtre se rouvrait aussitôt, qui se
 * déchirait à son tour, ce qui effaçait le second. Un cycle de 1 200 ms, sans
 * fin, sur toutes les parties — et le duel n'avançait plus, l'enchaînement
 * automatique s'arrêtant sur la dernière carte.
 *
 * Un ensemble, donc. Les clés portent leur question, rien n'a besoin d'être
 * purgé entre deux questions.
 */
export function apresDecollement(decolles: ReadonlySet<string>, cle: string): ReadonlySet<string> {
  return new Set(decolles).add(cle);
}

/**
 * La pile des stickers, un tic d'horloge plus tard.
 *
 * Une carte y entre une fois, dès que sa fenêtre s'ouvre, et l'effet qui l'y
 * met repasse à chaque tic : l'ajout doit donc être idempotent. Il ne
 * regardait que la pile — or décoller une carte l'en retire. Au tic suivant,
 * elle n'y était plus, et l'effet la remettait : le sticker qu'on venait de
 * décoller revenait aussitôt. Une carte décollée ne rentre plus.
 */
export function empiler<T extends { id: string }>(pile: readonly T[], carte: T, decolles: ReadonlySet<string>): readonly T[] {
  if (decolles.has(carte.id) || pile.some((c) => c.id === carte.id)) return pile;
  return [...pile, carte];
}
