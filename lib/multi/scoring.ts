import { type DuelPlayerSummary, type ScorableAnswer, scorePlayer } from "@/lib/duel/scoring";
import { vainqueurDeVitesse } from "@/lib/multi/regles";

/**
 * Le score d'une partie à plusieurs : le barème du duel, joueur par joueur.
 *
 * `scorePlayer` ne connaît qu'un joueur et reçoit de l'appelant qui a gagné
 * le point de vitesse. C'est la seule chose qui dépend des autres : on la
 * calcule ici sur N joueurs, et tout le reste — base, certitude, série,
 * saignée — reste le barème du duel, sans une ligne recopiée.
 */
export function scorePartie(
  questionIds: string[],
  usernames: string[],
  reponses: ScorableAnswer[],
  limitMsFor: (questionId: string) => number,
): Map<string, DuelPlayerSummary> {
  const vitesse = new Map<string, string>();
  for (const qid of questionIds) {
    const gagnant = vainqueurDeVitesse(reponses.filter((r) => r.questionId === qid));
    if (gagnant) vitesse.set(qid, gagnant);
  }

  const parJoueur = new Map<string, DuelPlayerSummary>();
  for (const username of usernames) {
    parJoueur.set(
      username,
      scorePlayer(
        questionIds,
        reponses.filter((r) => r.username === username),
        limitMsFor,
        (qid) => vitesse.get(qid) === username,
      ),
    );
  }
  return parJoueur;
}

export interface LigneDeClassement {
  username: string;
  points: number;
  correct: number;
  answered: number;
  averageMs: number | null;
  bestCombo: number;
  /** 1 pour le premier ; deux joueurs à égalité parfaite partagent le même rang. */
  rang: number;
}

/**
 * Qui passe devant qui, à la fin.
 *
 * Négatif si `a` se classe avant `b`, positif si après, zéro pour une égalité
 * parfaite — c'est ce zéro qui fait partager un rang.
 *
 * Les points d'abord ; à égalité, les bonnes réponses — avoir su vaut mieux
 * qu'avoir parié juste ; puis le temps moyen. Un joueur sans aucune réponse
 * n'a pas de temps moyen, et passe derrière : il ne gagne pas au chrono en
 * n'ayant rien dit. Au-delà, l'égalité est parfaite et le rang se partage,
 * plutôt que de dépendre de l'ordre d'arrivée dans le salon.
 */
export function comparerClassement(
  a: Omit<LigneDeClassement, "rang">,
  b: Omit<LigneDeClassement, "rang">,
): number {
  if (a.points !== b.points) return b.points - a.points;
  if (a.correct !== b.correct) return b.correct - a.correct;
  if (a.averageMs !== b.averageMs) {
    if (a.averageMs === null) return 1;
    if (b.averageMs === null) return -1;
    return a.averageMs - b.averageMs;
  }
  return 0;
}

/** Le classement, du premier au dernier, rangs partagés compris. */
export function classer(scores: Map<string, DuelPlayerSummary>): LigneDeClassement[] {
  const lignes = [...scores].map(([username, s]) => ({
    username,
    points: s.points,
    correct: s.correct,
    answered: s.answered,
    averageMs: s.averageMs,
    bestCombo: s.bestCombo,
  }));
  lignes.sort(comparerClassement);
  const classees: LigneDeClassement[] = [];
  lignes.forEach((l, i) => {
    const precedente = classees[i - 1];
    const rang = precedente && comparerClassement(precedente, l) === 0 ? precedente.rang : i + 1;
    classees.push({ ...l, rang });
  });
  return classees;
}
