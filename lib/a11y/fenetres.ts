/**
 * Ce qui compte comme une fenêtre modale, pour tout le jeu.
 *
 * Deux sortes : celles qui le déclarent (`aria-modal="true"`), et les
 * `<dialog>` natifs ouverts par `showModal()` (components/ui/modale.tsx), qui
 * ne portent pas l'attribut — le navigateur les sait modaux sans lui. Chacun
 * cherchait les fenêtres avec son propre sélecteur, et la pause ne voyait que
 * la première sorte : Échap sur « Tes signalements » ouvrait une pause
 * invisible sous le dialogue, au lieu de le refermer (audit d'accessibilité du
 * 20 novembre 2026).
 *
 * Pur, sans écran : importable d'un test.
 */
export const FENETRES_MODALES = '[aria-modal="true"], dialog:modal';

/** Ce qu'il faut savoir d'un nœud pour le situer par rapport à une fenêtre. */
export interface NoeudSitue {
  contains(autre: NoeudSitue | null): boolean;
}

/**
 * Une fenêtre modale est-elle ouverte, en dehors de `soi` ?
 *
 * `soi` est la fenêtre qui pose la question — la pause, ouverte, est
 * elle-même une fenêtre, et ne doit pas s'empêcher de se refermer.
 */
export function autreFenetreOuverte<T extends NoeudSitue>(
  doc: { querySelectorAll(selecteur: string): ArrayLike<T> },
  soi: T | null,
): boolean {
  return Array.from(doc.querySelectorAll(FENETRES_MODALES)).some((m) => m !== soi && !(soi?.contains(m) ?? false));
}
