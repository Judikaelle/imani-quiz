/**
 * Les matières d'une partie, une ou plusieurs.
 *
 * Une partie ne portait qu'un thème : celui du sélecteur, ou rien pour « tout
 * le corpus ». On choisit maintenant les matières à la case, et il en faut
 * donc une liste — rangée dans la même colonne `theme`, séparée par des
 * virgules, plutôt que dans une table de plus.
 *
 * Ce n'est pas de la paresse : la colonne existe des deux côtés (Hyphe écrit
 * dans la même table), une valeur à un seul thème reste exactement ce qu'elle
 * était, et les parties déjà jouées se relisent sans rien migrer.
 */

import type { Dictionnaire } from "@/lib/i18n/fr";

const SEPARATEUR = ",";

/** Les matières d'une partie. Vide veut dire « toutes ». */
export function slugsDeMatieres(theme: string | null | undefined): string[] {
  if (!theme) return [];
  return theme
    .split(SEPARATEUR)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** L'écriture inverse, pour la colonne. Une liste vide vaut null — « toutes ». */
export function matieresEnTheme(slugs: string[]): string | null {
  const propres = [...new Set(slugs.map((s) => s.trim()).filter(Boolean))];
  return propres.length ? propres.join(SEPARATEUR) : null;
}

/**
 * Ce qu'on affiche à la place de la liste.
 *
 * Au-delà de deux, on compte plutôt qu'on énumère : « Histoire, Sciences,
 * Géographie, Sport, Cinéma » ne tient pas dans un bouton, et la liste exacte
 * est de toute façon à un clic dans le sélecteur.
 */
export function libelleDesMatieres(
  theme: string | null | undefined,
  nom: (slug: string) => string | undefined,
  // Sans défaut : un appel qui l'oubliait restait en français (le salon royale).
  t: Dictionnaire,
): string {
  const slugs = slugsDeMatieres(theme);
  if (slugs.length === 0) return t.quiz.choixDeMatieres.toutes;
  if (slugs.length === 1) return nom(slugs[0]) ?? slugs[0];
  if (slugs.length === 2) return t.quiz.choixDeMatieres.et(nom(slugs[0]) ?? slugs[0], nom(slugs[1]) ?? slugs[1]);
  return t.quiz.choixDeMatieres.nombre(slugs.length);
}
