import { chiffreDuDecompte, type PhaseQuestion, phaseDeQuestion } from "@/lib/duel/lecture";
import { saigneePour } from "@/lib/duel/scoring";

/**
 * Tout ce que l'écran de jeu déduit d'un seul nombre : le temps écoulé.
 *
 * Ces huit valeurs vivaient dans le corps de rendu de la salle, entre deux
 * balises — donc sans un test, alors que `lecture.ts`, juste à côté, en a onze
 * pour la seule frappe de l'énoncé. Elles décident pourtant de ce qu'on voit
 * et de ce qu'on peut faire : la phase, le décompte, la barre, le verrou des
 * propositions, et ce que le retard coûte pendant qu'il court.
 */

export interface EtatDuTour {
  phase: PhaseQuestion;
  /** Le chiffre du « 3, 2, 1 », ou zéro quand on n'y est plus. */
  decompte: number;
  /** Le chrono de CETTE question, allongé pour sa longueur — voir questionTimerSeconds. */
  limitMs: number;
  timeUp: boolean;
  /** La part de chrono qui reste, entre 0 et 1 : c'est la barre. */
  reste: number;
  secondesRestantes: number;
  /** Ce que le retard a déjà coûté. Zéro une fois la certitude posée : le chrono ne court plus. */
  saignee: number;
  /** Les propositions se laissent-elles encore cliquer ? */
  verrouille: boolean;
}

export function etatDuTour({
  elapsedMs,
  timerSeconds,
  lectureMs,
  premiere,
  engage,
}: {
  elapsedMs: number;
  timerSeconds: number;
  /** Combien de temps l'énoncé de CETTE question reste seul — voir lectureDe. */
  lectureMs: number;
  /** Seule la première question a le décompte ; les suivantes n'ont que la lecture. */
  premiere: boolean;
  /** La certitude est-elle posée ? C'est elle qui referme le tour. */
  engage: boolean;
}): EtatDuTour {
  const phase = phaseDeQuestion(elapsedMs, premiere, lectureMs);
  const limitMs = timerSeconds * 1000;
  const timeUp = elapsedMs >= limitMs;
  return {
    phase,
    decompte: chiffreDuDecompte(elapsedMs, premiere, lectureMs),
    limitMs,
    timeUp,
    // Le chrono ne s'arrête jamais de lui-même : choisir une proposition
    // n'achète pas de temps, hésiter entre deux se paie en vitesse.
    reste: Math.min(1, Math.max(0, 1 - elapsedMs / limitMs)),
    secondesRestantes: Math.max(0, Math.ceil((limitMs - Math.max(0, elapsedMs)) / 1000)),
    saignee: engage ? 0 : saigneePour(Math.max(0, elapsedMs - limitMs)),
    // `timeUp` ne verrouille pas : la saignée n'a de sens que si l'on peut
    // encore répondre pendant qu'elle court. C'est la règle annoncée — « la
    // question reste jouable, mais chaque hésitation coûte plus cher que la
    // précédente » — et elle était contredite ici.
    verrouille: engage || phase !== "reponse",
  };
}
