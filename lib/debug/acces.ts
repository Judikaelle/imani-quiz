import { estAdministrateur } from "@/lib/auth/roles";

/**
 * Qui a droit au mode debug.
 *
 * Les administrateurs, et eux seuls (lib/auth/roles.ts). C'était « tout
 * compte nommé » jusqu'au 20 novembre 2026, quand l'inscription libre a été
 * décidée pour la V1. Le compte de démonstration sert à faire
 * essayer le jeu : lui ouvrir un écran qui simule des animations et détaille
 * le corpus n'aurait aucun sens, et l'écran lui-même n'est pas conçu pour être
 * vu par quelqu'un qui découvre.
 *
 * La garde est ici, en un seul endroit, et non recopiée dans la page et dans
 * le menu : deux exemplaires finissent toujours par diverger, et celui qu'on
 * oublie est celui qui laisse passer.
 */
export function peutDebugger(username: string | null | undefined): boolean {
  return estAdministrateur(username);
}
