import { isDemoUsername } from "@/lib/auth/demo";

/**
 * Qui a droit au mode debug.
 *
 * Les comptes nommés, et eux seuls. Le compte de démonstration sert à faire
 * essayer le jeu : lui ouvrir un écran qui simule des animations et détaille
 * le corpus n'aurait aucun sens, et l'écran lui-même n'est pas conçu pour être
 * vu par quelqu'un qui découvre.
 *
 * La garde est ici, en un seul endroit, et non recopiée dans la page et dans
 * le menu : deux exemplaires finissent toujours par diverger, et celui qu'on
 * oublie est celui qui laisse passer.
 */
export function peutDebugger(username: string | null | undefined): boolean {
  return !!username && !isDemoUsername(username);
}
