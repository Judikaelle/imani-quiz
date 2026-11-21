/**
 * Pourquoi une séance d'Entraînement n'a pas pu démarrer, en une phrase.
 *
 * Toute exception qui n'était pas une redirection — réseau coupé, session
 * expirée, panne de base — se disait « Aucune question disponible : essaie un
 * autre réglage » : un conseil faux, donné à tout le monde (audit
 * d'accessibilité du 20 novembre 2026). Les causes que le serveur connaît —
 * séance vide, session perdue, quota — reviennent désormais en refus, avec
 * leur phrase ; tout le reste est une panne, et se dit comme telle.
 *
 * Pourquoi pas le message de l'erreur : en production, Next masque celui
 * d'une action serveur qui lève. Le navigateur ne sait donc rien distinguer
 * de ce qui arrive en exception — d'où les refus.
 */

export const SEANCE_VIDE = "Aucune question disponible pour ces matières — essaie un autre réglage.";
export const SESSION_EXPIREE = "Ta session a expiré — reconnecte-toi pour lancer une séance.";
export const PANNE_DE_CREATION = "La séance n'a pas pu démarrer : la connexion ou le serveur a lâché. Réessaie dans un instant.";

/** Levée par la création quand les matières choisies n'ont aucune question. */
export class SeanceVide extends Error {
  constructor() {
    super("Aucune question disponible pour ces matières.");
    this.name = "SeanceVide";
  }
}

/**
 * Ce que l'écran dit d'une exception levée par l'action de création ; null
 * pour la redirection vers la séance, que `redirect()` lève pour naviguer et
 * qu'il faut relancer.
 */
export function phraseDeLEchec(e: unknown): string | null {
  if (e instanceof Error && e.message.includes("NEXT_REDIRECT")) return null;
  return PANNE_DE_CREATION;
}
