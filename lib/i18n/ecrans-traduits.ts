/**
 * Les fichiers dont tout le texte affiché passe par un dictionnaire.
 *
 * Chemins depuis la racine du dépôt. `lib/i18n/fuite.test.ts` les relit et
 * refuse qu'un texte en dur y revienne : un écran traduit à moitié se voit en
 * pleine partie, pas au build. Chaque tâche de migration l'allonge.
 */
export const ECRANS_TRADUITS: readonly string[] = [];
