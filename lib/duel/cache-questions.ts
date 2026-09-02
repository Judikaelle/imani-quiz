import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * Le cache des questions, en mémoire de processus.
 *
 * Chaque sondage — une fois par seconde et par joueur — relisait les questions
 * de la partie dans la base de contenu : celle de la question en cours pour
 * l'arbitre, et *toutes* celles du duel une fois la partie finie, pour scorer.
 * Sur un duel de dix questions, cela faisait une dizaine de lignes relues cent
 * fois pendant le projecteur, pour un contenu qui ne bouge pas.
 *
 * Il ne bouge pas, précisément : une question est du contenu figé, écrit par
 * Hyphe. La seule chose qui puisse changer sous nos pieds est une correction
 * faite là-bas pendant qu'on joue — d'où une durée de vie courte plutôt qu'un
 * cache éternel, et l'énoncé corrigé arrive au tour d'après.
 *
 * En mémoire de processus, donc perdu à chaque démarrage à froid et non
 * partagé entre instances. C'est voulu : le gain est sur la rafale de sondages
 * d'une même partie, qui tombe sur la même instance, et il n'y a rien à
 * invalider quand tout expire tout seul.
 */

/** Assez pour tenir un duel entier, assez court pour qu'une correction chez Hyphe arrive vite. */
export const DUREE_CACHE_MS = 60_000;

interface Entree {
  question: SessionQuestion;
  jusqua: number;
}

const cache = new Map<string, Entree>();

/** Ce qu'on a déjà, pour les identifiants demandés — les autres restent à charger. */
export function questionsEnCache(ids: string[], maintenant = Date.now()): Map<string, SessionQuestion> {
  const trouvees = new Map<string, SessionQuestion>();
  for (const id of ids) {
    const entree = cache.get(id);
    if (!entree) continue;
    if (entree.jusqua <= maintenant) {
      cache.delete(id);
      continue;
    }
    trouvees.set(id, entree.question);
  }
  return trouvees;
}

export function mettreEnCache(questions: Iterable<SessionQuestion>, maintenant = Date.now()): void {
  for (const question of questions) {
    cache.set(question.id, { question, jusqua: maintenant + DUREE_CACHE_MS });
  }
}

/** Pour les tests, et pour le jour où l'on voudra forcer une relecture. */
export function viderCacheQuestions(): void {
  cache.clear();
}
