import type { QuestionDuTirage, ThemeWithCount } from "@/lib/quiz/queries";

/**
 * Le corpus réduit, en mémoire de processus.
 *
 * `collectQuestionIdsWithTypes` ramène trois colonnes de tout le contenu —
 * quelques milliers de lignes — et n'est mémoïsée que par le `cache()` de
 * React, c'est-à-dire **par requête HTTP**. C'était sans conséquence tant
 * qu'on tirait à la création d'une partie. Le Battle Royale rallonge sa liste
 * en cours de route, et cinquante arbitres tombent sur la même charnière :
 * cinquante lectures du corpus en un instant, dans un mode dont toute la
 * conception vise cent soixante-quinze lignes par seconde.
 *
 * Même motif et même justification que lib/duel/cache-questions.ts : le
 * corpus est du contenu figé, écrit par Hyphe ; une correction faite là-bas
 * pendant qu'on joue arrive au lot suivant. En mémoire de processus, donc
 * perdu à chaque démarrage à froid et non partagé entre instances — c'est
 * voulu, il n'y a rien à invalider quand tout expire tout seul.
 */

/** Assez pour tenir une rafale de charnières, assez court pour ne rien figer. */
export const DUREE_CACHE_CORPUS_MS = 60_000;

let entree: { corpus: QuestionDuTirage[]; jusqua: number } | null = null;

export function corpusEnCache(maintenant = Date.now()): QuestionDuTirage[] | null {
  if (!entree || entree.jusqua <= maintenant) {
    entree = null;
    return null;
  }
  return entree.corpus;
}

export function mettreLeCorpusEnCache(corpus: QuestionDuTirage[], maintenant = Date.now()): void {
  entree = { corpus, jusqua: maintenant + DUREE_CACHE_CORPUS_MS };
}

/**
 * La liste des matières et leurs comptes, même durée et même raison.
 *
 * L'agrégat parcourait tout le contenu à chaque ouverture d'un écran de
 * configuration — Multijoueur, Royale, Entraînement, salle des Playoffs,
 * bilan de séance —, sur la base de Hyphe, pour une liste qui ne bouge
 * qu'avec ce que Hyphe écrit.
 */
let themes: { liste: ThemeWithCount[]; jusqua: number } | null = null;

export function themesEnCache(maintenant = Date.now()): ThemeWithCount[] | null {
  if (!themes || themes.jusqua <= maintenant) {
    themes = null;
    return null;
  }
  return themes.liste;
}

export function mettreLesThemesEnCache(liste: ThemeWithCount[], maintenant = Date.now()): void {
  themes = { liste, jusqua: maintenant + DUREE_CACHE_CORPUS_MS };
}

/** Pour les tests, et pour le jour où l'on voudra forcer une relecture. */
export function viderLeCorpus(): void {
  entree = null;
  themes = null;
}
