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

/** Un identifiant de matière : des lettres, des chiffres, des tirets. */
const SLUG = /^[\p{Ll}\p{N}][\p{Ll}\p{N}_-]{0,63}$/u;
/** Plus que tout le catalogue des matières, et bien moins qu'un texte qu'on colle. */
const MATIERES_MAX = 120;

/**
 * La matière qu'envoie le navigateur, ramenée à ce qui peut en être une — ou
 * null, « toutes ». Elle se stockait brute, jusqu'à un mégaoctet, s'affichait
 * aux autres joueurs du salon et se redécoupait pour chaque question du
 * corpus (audit du 1er décembre 2026).
 */
export function themeRecevable(brut: unknown): string | null {
  if (typeof brut !== "string" || brut.length > MATIERES_MAX * 66) return null;
  const slugs = slugsDeMatieres(brut);
  if (slugs.length > MATIERES_MAX || !slugs.every((s) => SLUG.test(s))) return null;
  return matieresEnTheme(slugs);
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
