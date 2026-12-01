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

/**
 * Les causes se disent par code, et c'est l'écran qui les met en phrase
 * (`solo.creer.refus`, dans la langue de qui joue) : une action serveur n'a
 * rien à composer dans la langue d'une seule personne.
 */
export type RefusDeCreation = "seance-vide" | "session-expiree" | "trop-de-creations";
export type EchecDeCreation = RefusDeCreation | "panne";

export const SEANCE_VIDE: RefusDeCreation = "seance-vide";
export const SESSION_EXPIREE: RefusDeCreation = "session-expiree";
export const TROP_DE_CREATIONS: RefusDeCreation = "trop-de-creations";
export const PANNE_DE_CREATION: EchecDeCreation = "panne";

/** Levée par la création quand les matières choisies n'ont aucune question. */
export class SeanceVide extends Error {
  constructor() {
    super("Aucune question disponible pour ces matières.");
    this.name = "SeanceVide";
  }
}

/**
 * Le code de ce que l'écran dit d'une exception levée par l'action de
 * création ; null pour la redirection vers la séance, que `redirect()` lève
 * pour naviguer et qu'il faut relancer.
 */
export function phraseDeLEchec(e: unknown): EchecDeCreation | null {
  if (e instanceof Error && e.message.includes("NEXT_REDIRECT")) return null;
  return PANNE_DE_CREATION;
}
