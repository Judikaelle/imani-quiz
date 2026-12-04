import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { cache } from "react";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { playerName } from "@/lib/duel/display";
import { getQuestionsByIds, getQuestionsEnLangues } from "@/lib/duel/question-pool";
import { langueDeLaPartie, type Langue } from "@/lib/i18n/langues";
import { questionTimerSeconds, scoreDuel } from "@/lib/duel/scoring";
import { type Confidence, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { reponsesDe } from "@/lib/stats/reponses";

export interface DuelHistoryRow {
  id: string;
  opponent: string | null;
  myScore: number;
  opponentScore: number;
  totalQuestions: number;
  theme: string | null;
  createdAt: Date;
}

/**
 * Les duels terminés de cette personne, le plus récent en tête.
 *
 * Le duel est retiré depuis le 4 octobre 2026 : plus aucun ne s'écrit, et
 * leur écran est parti avec lui. Ceux qui ont été joués restent comptés dans
 * les Statistiques (lib/stats/resultats.ts), sans lien.
 */
export async function listDuelHistory(username: string): Promise<DuelHistoryRow[]> {
  const db = getDuelDb();
  const sessions = await db
    .select()
    .from(duelSession)
    .where(
      and(
        eq(duelSession.status, "finished"),
        // Une manche de Playoffs est une duel_session comme une autre, et se
        // retrouvait listée ici comme un duel à part entière : un BO3 ajoutait
        // trois lignes à l'historique des duels, faussait le bilan V/D/N, et
        // chaque ligne menait vers /duel/[id] — la manche détachée de son
        // match. Les matchs ont leur propre historique (listDuelMatchHistory).
        isNull(duelSession.matchId),
        // Les parties fabriquées par le mode debug n'y figurent pas.
        eq(duelSession.debug, false),
        or(eq(duelSession.hostUsername, username), eq(duelSession.guestUsername, username)),
      ),
    )
    .orderBy(desc(duelSession.createdAt))
    .all();
  if (sessions.length === 0) return [];

  const answers = await db
    .select()
    .from(duelAnswer)
    .where(
      inArray(
        duelAnswer.duelSessionId,
        sessions.map((s) => s.id),
      ),
    )
    .all();

  // Points depend on each question's own clock, which depends on its text —
  // fetched once for every question across every past duel rather than per
  // session.
  const byId = await getQuestionsByIds([...new Set(sessions.flatMap((s) => s.questionIds))]);

  return sessions.map((s) => {
    const isHost = s.hostUsername === username;
    const scored = scoreDuel(
      s.questionIds,
      s.hostUsername,
      s.guestUsername,
      answers.filter((a) => a.duelSessionId === s.id),
      (qid) => questionTimerSeconds(byId.get(qid) ?? null, s) * 1000,
    );
    return {
      id: s.id,
      // Le nom lisible, pas l'identité technique : un compte de démo
      // s'appelle « demo:Tony|bbb222 » en base, et c'est tel quel que
      // l'historique l'affichait. playerName fait déjà ce ménage partout
      // ailleurs (lib/duel/display.ts).
      opponent: playerName(isHost ? s.guestUsername : s.hostUsername),
      myScore: isHost ? scored.host.points : scored.guest.points,
      opponentScore: isHost ? scored.guest.points : scored.host.points,
      totalQuestions: s.questionIds.length,
      theme: s.theme,
      createdAt: s.createdAt,
    };
  });
}

export interface DuelCalibrationBucket {
  confidence: Confidence;
  total: number;
  correct: number;
  accuracy: number | null;
}

const MIN_DUEL_CALIBRATION_SAMPLE = 5;

/** Same "confidence vs. actual accuracy" read as getCalibration in lib/quiz/queries.ts, scoped to duel answers — real-time pressure makes overconfidence a different (often worse) failure mode than solo quiz. */
export async function getDuelCalibration(username: string): Promise<DuelCalibrationBucket[]> {
  // Tous modes confondus : la calibration mesure une connaissance de soi, pas
  // une performance contre quelqu'un. Une annonce tenue seul vaut exactement
  // celle tenue face à un adversaire — ou à quarante-neuf. Voir reponsesDe.
  const rows = await reponsesDe(getDuelDb(), username);
  const withConfidence = rows.filter((r): r is typeof r & { confidence: Confidence } => r.confidence !== null);

  return CONFIDENCE_OPTIONS.map(({ value: confidence }) => {
    const subset = withConfidence.filter((r) => r.confidence === confidence);
    const correct = subset.filter((r) => r.correct).length;
    return {
      confidence,
      total: subset.length,
      correct,
      accuracy: subset.length >= MIN_DUEL_CALIBRATION_SAMPLE ? correct / subset.length : null,
    };
  });
}

/**
 * Une question ratée, et de quoi ne plus la rater.
 *
 * Rejouer ses erreurs vaut mieux que relire ses réussites, à condition d'avoir
 * sous les yeux ce qui manquait au moment de répondre : la bonne réponse,
 * l'explication, et surtout le moyen mnémotechnique — c'est lui qui fait
 * qu'une réponse tient, plutôt que de se re-tromper au duel suivant.
 */
export interface DuelMistake {
  questionId: string;
  question: string;
  answer: string;
  explanation: string | null;
  /** L'astuce de rétention, écrite à la main sur la fiche (voir quiz_question.mnemonic). */
  mnemonic: string | null;
  /** Ce qui a été répondu la dernière fois qu'on s'est trompé. */
  choice: string | null;
  /**
   * La certitude annoncée lors de cette erreur-là.
   *
   * Une erreur commise « certain » et une erreur commise « au hasard » ne
   * demandent pas le même travail : la première est une croyance fausse, et
   * c'est la plus coûteuse — on ne la remet pas en question, donc on ne la
   * corrige pas toute seule. La seconde n'est qu'un trou.
   *
   * Nulle quand la question s'est refermée sans qu'on ait misé : le chrono
   * peut trancher avant l'annonce.
   */
  confidence: Confidence | null;
  /** Pourquoi cette proposition-là était fausse, quand la fiche le dit. */
  choiceNote: string | null;
  /** Nombre de fois où cette question a été ratée. */
  times: number;
  lastMissedAt: Date;
  /**
   * La dernière rencontre avec cette question a-t-elle été juste ?
   *
   * Une erreur corrigée reste au journal — c'est ce qui permet de voir qu'on
   * a appris — mais elle n'a plus à réclamer la même attention.
   */
  recovered: boolean;
  documentTitle: string;
  documentSlug: string;
}

/**
 * Toutes les questions ratées par ce joueur, la plus récemment ratée en tête.
 *
 * Mémoïsé par requête : l'onglet Mes erreurs la lit, et la pastille de son
 * onglet aussi (components/historique/pastille-a-revoir.tsx).
 */
export const listDuelMistakes = cache(async (username: string): Promise<DuelMistake[]> => {
  // Toutes les réponses, pas seulement les fausses : c'est la dernière
  // rencontre qui dit si l'erreur a été corrigée depuis. Tous modes
  // confondus, la plus récente en tête — voir reponsesDe.
  const rows = await reponsesDe(getDuelDb(), username);

  interface Suivi {
    times: number;
    lastMissedAt: Date;
    choice: string | null;
    confidence: Confidence | null;
    /** L'issue de la rencontre la plus récente — la première ligne vue, l'ordre étant décroissant. */
    recovered: boolean;
    /** La langue de la dernière erreur : le choix relevé est un texte de cette langue. */
    langue: Langue;
    /** La dernière erreur a-t-elle déjà été relevée ? */
    erreurVue: boolean;
  }
  const parQuestion = new Map<string, Suivi>();
  for (const row of rows) {
    let suivi = parQuestion.get(row.questionId);
    if (!suivi) {
      suivi = {
        times: 0,
        lastMissedAt: row.quand,
        choice: null,
        confidence: null,
        recovered: row.correct,
        erreurVue: false,
        langue: "fr",
      };
      parQuestion.set(row.questionId, suivi);
    }
    if (row.correct) continue;
    suivi.times += 1;
    if (!suivi.erreurVue) {
      suivi.lastMissedAt = row.quand;
      suivi.choice = row.choice;
      suivi.confidence = row.confidence;
      suivi.langue = langueDeLaPartie(row);
      suivi.erreurVue = true;
    }
  }

  const ratees = [...parQuestion.entries()].filter(([, s]) => s.times > 0);
  if (ratees.length === 0) return [];

  const questions = await getQuestionsEnLangues(new Map(ratees.map(([id, s]) => [id, s.langue])));
  return ratees
    .flatMap(([id, suivi]) => {
      const q = questions.get(id);
      // Une question retirée du corpus depuis : on ne peut plus rien en dire,
      // et une ligne vide n'apprendrait rien.
      if (!q) return [];
      return [
        {
          questionId: id,
          question: q.question,
          answer: q.answer,
          explanation: q.explanation,
          mnemonic: q.mnemonic,
          choice: suivi.choice,
          confidence: suivi.confidence,
          choiceNote: suivi.choice ? (q.choiceNotes?.[suivi.choice] ?? null) : null,
          times: suivi.times,
          lastMissedAt: suivi.lastMissedAt,
          recovered: suivi.recovered,
          documentTitle: q.documentTitle,
          documentSlug: q.documentSlug,
        } satisfies DuelMistake,
      ];
    })
    .sort((a, b) => b.lastMissedAt.getTime() - a.lastMissedAt.getTime());
});

/**
 * Une question déjà rencontrée, et de quoi la retenir.
 *
 * Pierre, le 1er novembre 2026 : une liste des questions rencontrées, avec
 * leur explication et leur astuce, « afin de faciliter l'apprentissage ».
 * « Mes erreurs » n'en montrait que la part ratée ; on apprend aussi de ce
 * qu'on a trouvé de justesse, ou au hasard.
 */
export interface QuestionRencontree {
  questionId: string;
  question: string;
  answer: string;
  explanation: string | null;
  mnemonic: string | null;
  /** Combien de fois elle est tombée, tous modes confondus. */
  vues: number;
  /** Combien de fois elle a été ratée. */
  ratees: number;
  /** La rencontre la plus récente. */
  derniere: { choice: string | null; correct: boolean; confidence: Confidence | null; quand: Date };
  /** La dernière erreur, quand il y en a eu une : ce qui a été répondu, avec quelle certitude, et pourquoi c'était faux. */
  derniereErreur: { choice: string | null; confidence: Confidence | null; note: string | null } | null;
  documentTitle: string;
  documentSlug: string;
}

/** Toutes les questions rencontrées par ce joueur, la plus récemment rencontrée en tête. */
export const listQuestionsRencontrees = cache(async (username: string): Promise<QuestionRencontree[]> => {
  // La plus récente en tête : la première ligne vue d'une question est sa
  // dernière rencontre, la première fausse sa dernière erreur.
  const rows = await reponsesDe(getDuelDb(), username);
  interface Suivi {
    vues: number;
    ratees: number;
    derniere: QuestionRencontree["derniere"];
    derniereErreur: { choice: string | null; confidence: Confidence | null } | null;
    /** La langue de la dernière erreur, sinon de la dernière rencontre — celle des choix montrés. */
    langue: Langue;
  }
  const parQuestion = new Map<string, Suivi>();
  for (const row of rows) {
    let suivi = parQuestion.get(row.questionId);
    if (!suivi) {
      suivi = {
        vues: 0,
        ratees: 0,
        derniere: { choice: row.choice, correct: row.correct, confidence: row.confidence, quand: row.quand },
        derniereErreur: null,
        langue: langueDeLaPartie(row),
      };
      parQuestion.set(row.questionId, suivi);
    }
    suivi.vues += 1;
    if (row.correct) continue;
    suivi.ratees += 1;
    if (!suivi.derniereErreur) {
      suivi.derniereErreur = { choice: row.choice, confidence: row.confidence };
      suivi.langue = langueDeLaPartie(row);
    }
  }
  if (parQuestion.size === 0) return [];

  const questions = await getQuestionsEnLangues(new Map([...parQuestion].map(([id, s]) => [id, s.langue])));
  return [...parQuestion.entries()]
    .flatMap(([id, suivi]) => {
      const q = questions.get(id);
      // Retirée du corpus depuis : plus rien à en apprendre.
      if (!q) return [];
      return [
        {
          questionId: id,
          question: q.question,
          answer: q.answer,
          explanation: q.explanation,
          mnemonic: q.mnemonic,
          vues: suivi.vues,
          ratees: suivi.ratees,
          derniere: suivi.derniere,
          derniereErreur: suivi.derniereErreur
            ? { ...suivi.derniereErreur, note: suivi.derniereErreur.choice ? (q.choiceNotes?.[suivi.derniereErreur.choice] ?? null) : null }
            : null,
          documentTitle: q.documentTitle,
          documentSlug: q.documentSlug,
        } satisfies QuestionRencontree,
      ];
    })
    .sort((a, b) => b.derniere.quand.getTime() - a.derniere.quand.getTime());
});
