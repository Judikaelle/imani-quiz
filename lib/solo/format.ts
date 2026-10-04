/**
 * Les formats d'une séance d'Entraînement, sans rien d'autre.
 *
 * Séparés de lib/solo/queries.ts, qui parle à la base : le formulaire de
 * création les importait de là, et le paquet du navigateur emportait
 * drizzle-orm et tout le schéma avec eux (lib/depot/garde-client.test.ts).
 * Même raison que lib/duel/match-format.ts.
 */

/** Bornes du formulaire — au-delà, ce n'est plus une séance, c'est une soirée. */
export const SOLO_QUESTION_COUNTS = [5, 10, 15, 20, 30] as const;
