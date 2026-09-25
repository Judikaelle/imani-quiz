import { desc, eq, inArray } from "drizzle-orm";
import { isDemoUsername } from "@/lib/auth/demo";
import { getDb } from "@/lib/db/client";
import { document, duelSession, partie, quizQuestion } from "@/lib/db/schema";
import { DEMO_QUESTIONS, isDemoQuestionId } from "@/lib/duel/demo-questions";
import { getDuelDb } from "@/lib/duel/db";
import { mettreEnCache, questionsEnCache } from "@/lib/duel/cache-questions";
import { collectQuestionIdsWithTypes, matchesTheme, shuffled, type QuestionDuTirage, type SessionQuestion } from "@/lib/quiz/queries";

/**
 * Combien de duels récents on s'interdit de repiocher. Cinq couvre une soirée
 * de jeu, qui est le moment où une répétition se remarque — « on a eu la même
 * question dans les deux ».
 *
 * La fenêtre est **commune, pas personnelle** : ce sont les cinq derniers
 * duels du serveur, toutes personnes confondues, manches de Playoffs
 * comprises. À deux, c'est ce qu'on veut — on ne retombe pas sur la question
 * que l'autre vient d'avoir. À cent, il faudra la rendre personnelle.
 */
const DUEL_NO_REPEAT_SESSIONS = 5;

/** De quoi retrouver cinq vrais duels même si des parties de démo se sont glissées devant. */
const DUEL_NO_REPEAT_LOOKBACK = DUEL_NO_REPEAT_SESSIONS * 8;

/**
 * Le corpus d'où pickDuelQuestions et lotHorsPartie tirent tous deux, réduit
 * au mode et au thème demandés.
 *
 * Existe pour que ces deux tirages ne divergent pas en silence : sans ce
 * point unique, une évolution de cette règle de sélection — un mode de plus,
 * un thème renommé — n'aurait été appliquée qu'à l'un des deux, et l'écart ne
 * se serait vu qu'en pleine partie, pas au build.
 */
async function corpusPourLeTirage(mode: "qcm" | "libre", theme: string | null): Promise<QuestionDuTirage[]> {
  const tout = await collectQuestionIdsWithTypes(getDb());
  return tout.filter((q) => q.mode === mode && matchesTheme(q.types, theme ?? "culture-generale"));
}

/**
 * Picks the questions for a new duel, avoiding those the last few duels
 * already used.
 *
 * A uniform draw looks fair per duel and isn't over a run of them: ten
 * questions drawn twice from the ~2900-question mixed pool collide about 3 %
 * of the time, and on a single subject — 100 to 200 questions — that rises to
 * 40-67 %. The solo quiz already guards against this with a recency penalty;
 * duels had nothing.
 *
 * The exclusion window narrows rather than being all-or-nothing, so a small
 * subject still yields a full round instead of falling straight back to an
 * unconstrained draw.
 */
/**
 * Exported for lib/duel/match.ts, which draws each match round's questions the same way createDuel does.
 *
 * Deux protections, de force inégale :
 *
 * - `exclure`, strict : les questions des manches précédentes du même
 *   Playoffs. Une question revue d'une manche à l'autre saute aux yeux ; elle
 *   n'est reprise que si le thème n'a vraiment plus de quoi remplir la manche.
 * - la fenêtre des dernières parties, qui se resserre plutôt que de rendre
 *   une manche incomplète. Elle regarde les duels ET les parties à plusieurs :
 *   ne regarder que les duels laissait une soirée de multijoueur retomber sur
 *   ses propres questions d'une partie à l'autre.
 */
export async function pickDuelQuestions(
  count: number,
  mode: "qcm" | "libre",
  theme: string | null,
  exclure: string[] = [],
): Promise<string[]> {
  // Deux bases : le pool de questions appartient au contenu, la fenêtre de
  // non-répétition regarde les parties récentes.
  const db = getDuelDb();
  const tout = await corpusPourLeTirage(mode, theme);
  const exclues = new Set(exclure);
  const horsMatch = tout.filter((q) => !exclues.has(q.id));
  const pool = horsMatch.length >= count ? horsMatch : tout;

  // Les parties de démo tirent dans leur propre pool (lib/duel/demo-questions.ts),
  // donc leurs identifiants n'excluent jamais rien — mais elles occupaient les
  // cinq places de la fenêtre, et cinq d'affilée la vidaient entièrement : le
  // tirage suivant reprenait les questions du duel d'avant.
  const [duels, parties] = await Promise.all([
    db
      .select({ questionIds: duelSession.questionIds, hostUsername: duelSession.hostUsername, createdAt: duelSession.createdAt })
      .from(duelSession)
      // Deux essais au Banc n'ont pas à appauvrir la soirée suivante.
      .where(eq(duelSession.debug, false))
      .orderBy(desc(duelSession.createdAt))
      .limit(DUEL_NO_REPEAT_LOOKBACK)
      .all(),
    db
      .select({ questionIds: partie.questionIds, hostUsername: partie.hostUsername, createdAt: partie.createdAt })
      .from(partie)
      .orderBy(desc(partie.createdAt))
      .limit(DUEL_NO_REPEAT_LOOKBACK)
      .all(),
  ]);
  const recent = [...duels, ...parties]
    .filter((r) => !isDemoUsername(r.hostUsername))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, DUEL_NO_REPEAT_SESSIONS);

  for (let keep = recent.length; keep > 0; keep--) {
    const used = new Set(recent.slice(0, keep).flatMap((r) => r.questionIds));
    const fresh = pool.filter((q) => !used.has(q.id));
    if (fresh.length >= count) {
      return shuffled(fresh)
        .slice(0, count)
        .map((q) => q.id);
    }
  }

  return shuffled(pool)
    .slice(0, count)
    .map((q) => q.id);
}

/**
 * Un lot de questions pour rallonger une partie déjà commencée.
 *
 * Voisine de pickDuelQuestions, et non un paramètre de plus, pour deux
 * différences de fond :
 *
 * - **elle ne consulte pas la fenêtre de non-répétition.** C'est cela, lever
 *   la fenêtre : à ce stade il reste une poignée de survivants qui ont vu ces
 *   questions dans une partie PRÉCÉDENTE, il y a une heure, et une partie qui
 *   ne s'arrête jamais est pire qu'une question revue. Deux balayages de
 *   table en moins au passage — ni duel_session ni partie n'ont d'index sur
 *   created_at, et les royales font grossir leur blob question_ids.
 * - **elle ne retombe jamais sur le vivier entier.** Le `pool = horsMatch >= count ? … : tout`
 *   de pickDuelQuestions rendrait vingt identifiants quand il en reste quinze
 *   de frais, rejeux compris. Dans une même partie, un rejeu n'est pas une
 *   question revue : c'est un tour cassé.
 *
 * Rend donc entre zéro et `taille` identifiants, tous absents de `dejaPosees`.
 * Un tableau vide est un résultat, pas une panne.
 */
export async function lotHorsPartie(
  taille: number,
  mode: "qcm" | "libre",
  theme: string | null,
  dejaPosees: readonly string[],
): Promise<string[]> {
  const posees = new Set(dejaPosees);
  // Une partie de démonstration reste dans son pool : c'est la même règle
  // qu'à la création (voir creerPartie), et l'oublier donnerait à un compte
  // de démo des questions que sa base ne porte pas.
  if (dejaPosees.some(isDemoQuestionId)) {
    return shuffled(DEMO_QUESTIONS.filter((q) => !posees.has(q.id)))
      .slice(0, taille)
      .map((q) => q.id);
  }
  const tout = await corpusPourLeTirage(mode, theme);
  return shuffled(tout.filter((q) => !posees.has(q.id)))
    .slice(0, taille)
    .map((q) => q.id);
}

/**
 * Raw (unshuffled — choices keep their authored order) question rows by id,
 * for the duel's live state. Exported for lib/duel/match.ts.
 *
 * Single point of resolution for both pools: ids from the demo set
 * (lib/duel/demo-questions.ts) are answered locally, everything else goes
 * through the usual quiz_question/document join. Every caller downstream —
 * getDuelState, listDuelHistory, scoreMatchRounds — inherits demo support
 * for free from this one function.
 */
export async function getQuestionsByIds(ids: string[]): Promise<Map<string, SessionQuestion>> {
  if (ids.length === 0) return new Map();
  const demoIds = new Set(ids.filter(isDemoQuestionId));

  const result = new Map<string, SessionQuestion>();
  for (const question of DEMO_QUESTIONS) {
    if (demoIds.has(question.id)) result.set(question.id, question);
  }

  // Ce qu'on a déjà lu récemment. Le sondage repasse ici une fois par seconde
  // et par joueur pour un contenu qui ne bouge pas — voir cache-questions.ts.
  const dejaLues = questionsEnCache(ids.filter((id) => !demoIds.has(id)));
  for (const [id, question] of dejaLues) result.set(id, question);
  const realIds = ids.filter((id) => !demoIds.has(id) && !dejaLues.has(id));

  if (realIds.length > 0) {
    // getDb() et non la base reçue de l'appelant : ces lignes sont du
    // contenu, et six appelants sur six passaient celle des duels.
    const rows = await getDb()
      .select({
        id: quizQuestion.id,
        mode: quizQuestion.mode,
        question: quizQuestion.question,
        choices: quizQuestion.choices,
        answer: quizQuestion.answer,
        acceptedAnswers: quizQuestion.acceptedAnswers,
        explanation: quizQuestion.explanation,
        image: quizQuestion.image,
        mnemonic: quizQuestion.mnemonic,
        choiceNotes: quizQuestion.choiceNotes,
        documentId: document.id,
        documentTitle: document.title,
        documentSlug: document.slug,
      })
      .from(quizQuestion)
      .innerJoin(document, eq(document.id, quizQuestion.documentId))
      .where(inArray(quizQuestion.id, realIds))
      .all();
    for (const row of rows) result.set(row.id, row);
    mettreEnCache(rows);
  }

  return result;
}
