import { dictionnaire } from "./dictionnaire";
import type { Langue } from "./langues";

/**
 * Le nom d'une matière dans la langue donnée : la traduction rangée sous son
 * slug, sinon le nom de la base — le français, qui fait foi pour les matières.
 */
export function nomDeMatiere(slug: string, nomDeLaBase: string, langue: Langue): string {
  return dictionnaire(langue).matieres[slug] ?? nomDeLaBase;
}
