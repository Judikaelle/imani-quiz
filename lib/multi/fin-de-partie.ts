import type { QuestionAuProjecteur } from "@/lib/multi/reveal";

/**
 * Ce qu'une question de la partie a donné, pour le détail sous le classement.
 *
 * Pierre, le 1er novembre 2026 : en rouvrant le résultat d'une partie, la
 * liste des questions ne montrait que la bonne réponse et qui l'avait
 * trouvée — pas les erreurs. On y lit désormais sa propre réponse, juste ou
 * fausse, et ce que chacun des autres a répondu de travers.
 */
export interface LectureDeLaQuestion {
  /** Ma réponse, ou null si je n'ai rien répondu. */
  moi: { choice: string | null; correct: boolean } | null;
  trouvee: string[];
  /** Les autres qui se sont trompés, avec ce qu'ils ont répondu. */
  ratee: { username: string; choice: string | null }[];
  /** Ceux qui n'ont rien répondu, moi compris. */
  muets: string[];
}

export function lectureDeLaQuestion(ligne: Pick<QuestionAuProjecteur, "reponses">, joueurs: string[], moi: string): LectureDeLaQuestion {
  const r = ligne.reponses[moi];
  return {
    moi: r ? { choice: r.choice, correct: r.correct } : null,
    trouvee: joueurs.filter((u) => ligne.reponses[u]?.correct),
    ratee: joueurs
      .filter((u) => u !== moi && ligne.reponses[u] && !ligne.reponses[u]!.correct)
      .map((u) => ({ username: u, choice: ligne.reponses[u]!.choice })),
    muets: joueurs.filter((u) => !ligne.reponses[u]),
  };
}
