import { isDemoUsername } from "@/lib/auth/demo";

/**
 * Qui administre le jeu.
 *
 * La règle était « tout compte nommé » — c'est-à-dire tout compte qui n'est
 * pas la démonstration. Elle était vraie tant que les comptes nommés étaient
 * les deux personnes qui font le jeu, et elle accordait deux privilèges sans
 * le dire : le mode debug, qui réécrit les questions que tout le monde joue,
 * et l'exemption du quota de créations de parties.
 *
 * La V1 ouvre l'inscription à tout le monde (décidé par Pierre le 20 novembre
 * 2026). Un compte nommé n'y dira plus rien de la confiance qu'on lui
 * accorde : l'administration se déclare, ici, nom par nom.
 *
 * Dans le code et non dans une variable d'environnement : ajouter un
 * administrateur passe par un commit, se relit, et se retrouve dans
 * l'historique. Une faute de frappe dans une variable accorderait ou
 * retirerait le droit en silence.
 */
export const ADMINISTRATEURS: readonly string[] = ["pierre", "tony"];

export function estAdministrateur(username: string | null | undefined): boolean {
  if (!username || isDemoUsername(username)) return false;
  return ADMINISTRATEURS.includes(username.trim().toLowerCase());
}
