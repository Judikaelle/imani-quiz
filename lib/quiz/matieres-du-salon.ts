import { isDemoUsername } from "@/lib/auth/demo";
import { listQuizThemes, type ThemeWithCount } from "@/lib/quiz/queries";

/**
 * Les matières qu'on choisit au salon : le corpus cg-*, le seul commun à tous
 * les comptes. Une démonstration ne lit pas le contenu, même la liste — elle
 * n'a pas de matières à choisir.
 *
 * Les écrans de configuration les chargeaient ; ils se sont fondus dans le
 * salon le 30 octobre 2026, et ce sont les pages des salles qui les lisent.
 */
export async function matieresDuSalon(username: string): Promise<ThemeWithCount[]> {
  if (isDemoUsername(username)) return [];
  return (await listQuizThemes()).filter((t) => t.slug.startsWith("cg-"));
}
