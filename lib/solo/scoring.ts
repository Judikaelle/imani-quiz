import { DUEL_STAKE_GRACE_SECONDS } from "@/lib/duel/chrono";
import { type DuelQuestionRecord, questionPoints, tempsDeReponse } from "@/lib/duel/scoring";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * Le barème d'une séance d'entraînement : celui du duel, sans la vitesse.
 *
 * Le point de vitesse départage deux joueurs qui ont tous les deux juste. Seul,
 * il n'a rien à départager, et le donner systématiquement gonflerait les
 * scores d'entraînement au point de les rendre incomparables. Tout le reste
 * tient : la base, la bonne réponse, ce que l'annonce ajoute ou retire, la
 * série, et la saignée du temps.
 *
 * C'est ce qui permet à l'entraînement d'alimenter le même bilan que les
 * duels — la calibration surtout, qui mesure une connaissance de soi et non
 * une performance contre quelqu'un.
 */

export interface ReponseSolo {
  questionId: string;
  correct: boolean;
  confidence: Confidence | null;
  answeredAtMs: number;
  stakedAtMs?: number | null;
}

export interface BilanSeance {
  points: number;
  justes: number;
  repondues: number;
  /** La plus longue suite de bonnes réponses de la séance. */
  meilleureSerie: number;
  /** Temps moyen d'engagement, sur les questions répondues. */
  moyenneMs: number | null;
  detail: Map<string, DuelQuestionRecord>;
}

/**
 * Parcourt les questions dans leur ordre — le seul où une série ait un sens,
 * et où la saignée puisse être plafonnée par ce qui reste à perdre.
 *
 * Même règle qu'en duel : une question laissée sans réponse vaut sa base,
 * brise la série, et laisse la saignée courir la grâce entière — elle
 * décompte ce que le temps a mangé, plafonné par ce qu'il y avait à prendre.
 */
export function scoreSeance(
  questionIds: string[],
  reponses: ReponseSolo[],
  limitMsFor: (questionId: string) => number,
): BilanSeance {
  const parQuestion = new Map(reponses.map((r) => [r.questionId, r]));
  const detail = new Map<string, DuelQuestionRecord>();
  const temps: number[] = [];
  let points = 0;
  let justes = 0;
  let repondues = 0;
  let meilleureSerie = 0;
  let serie = 0;

  for (const qid of questionIds) {
    const reponse = parQuestion.get(qid);
    const limitMs = limitMsFor(qid);

    if (!reponse) {
      serie = 0;
      const brut = questionPoints({
        correct: false,
        confidence: null,
        combo: 0,
        speedBonus: false,
        answeredAtMs: null,
        // Personne n'a engagé : on compte la grâce entière, comme le duel.
        stakedAtMs: limitMs + DUEL_STAKE_GRACE_SECONDS * 1000,
        limitMs,
      });
      const saignee = Math.min(brut.saignee, points);
      points = points - saignee + brut.points;
      detail.set(qid, { ...brut, saignee, cumul: points });
      continue;
    }

    repondues++;
    temps.push(tempsDeReponse(reponse));
    serie = reponse.correct ? serie + 1 : 0;
    if (reponse.correct) {
      justes++;
      meilleureSerie = Math.max(meilleureSerie, serie);
    }

    const brut = questionPoints({
      correct: reponse.correct,
      confidence: reponse.confidence,
      combo: serie,
      // Jamais : il n'y a personne à devancer.
      speedBonus: false,
      answeredAtMs: tempsDeReponse(reponse),
      stakedAtMs: reponse.stakedAtMs,
      limitMs,
    });
    const saignee = Math.min(brut.saignee, points);
    points = points - saignee + brut.points;
    detail.set(qid, { ...brut, saignee, cumul: points });
  }

  return {
    points,
    justes,
    repondues,
    meilleureSerie,
    moyenneMs: temps.length ? Math.round(temps.reduce((a, b) => a + b, 0) / temps.length) : null,
    detail,
  };
}
