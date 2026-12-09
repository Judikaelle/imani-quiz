import { listQuizThemes, type ThemeWithCount } from "@/lib/quiz/queries";

/**
 * Les matières qu'on choisit au salon : le corpus cg-*, le seul commun à tous
 * les comptes — invités compris, depuis le 9 décembre 2026.
 *
 * Les écrans de configuration les chargeaient ; ils se sont fondus dans le
 * salon le 30 octobre 2026, et ce sont les pages des salles qui les lisent.
 */
export async function matieresDuSalon(): Promise<ThemeWithCount[]> {
  return (await listQuizThemes()).filter((t) => t.slug.startsWith("cg-"));
}
