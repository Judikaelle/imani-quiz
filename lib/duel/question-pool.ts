import { and, desc, eq, inArray } from "drizzle-orm";
import { isDemoUsername } from "@/lib/auth/demo";
import { getDb } from "@/lib/db/client";
import { document, partie, partieJoueur, questionTraduction, quizQuestion, soloSession } from "@/lib/db/schema";
import { DEMO_QUESTIONS, isDemoQuestionId, pickDemoQuestionIds, questionDeDemo } from "@/lib/duel/demo-questions";
import { getDuelDb } from "@/lib/duel/db";
import { mettreEnCache, questionsEnCache } from "@/lib/duel/cache-questions";
import type { Langue } from "@/lib/i18n/langues";
import { estBot } from "@/lib/multi/bots";
import { slugsDeMatieres } from "@/lib/quiz/matieres";
import { collectQuestionIdsWithTypes, matchesTheme, shuffled, type QuestionDuTirage, type SessionQuestion } from "@/lib/quiz/queries";

/**
 * Combien de parties récentes on s'interdit de repiocher. Cinq couvre une soirée
 * de jeu, qui est le moment où une répétition se remarque — « on a eu la même
 * question dans les deux ».
 *
 * La fenêtre est **personnelle** depuis le 10 décembre 2026 : ce sont les
 * cinq dernières parties ET séances d'Entraînement de qui va jouer, manches de
 * Playoffs comprises. Elle était commune au serveur — les cinq dernières
 * parties de tout le monde —, ce qui allait à deux ; avec le jeu sans compte,
 * deux inconnus se privaient l'un l'autre de questions, et un joueur revoyait
 * celles de sa propre séance d'hier dès que d'autres avaient joué entre-temps.
 */
const DUEL_NO_REPEAT_SESSIONS = 5;

/** De quoi retrouver cinq vraies parties même si des parties de démo se sont glissées devant. */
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
async function corpusPourLeTirage(mode: "qcm" | "libre", theme: string | null, langue: Langue): Promise<QuestionDuTirage[]> {
  const tout = await collectQuestionIdsWithTypes(getDb());
  return tout.filter(
    (q) =>
      q.mode === mode &&
      matchesTheme(q.types, theme ?? "culture-generale") &&
      // Une partie dans une autre langue que le français ne tire que les
      // questions traduites — pas celles « à adapter », pas les autres.
      (langue === "fr" || q.langues.has(langue)),
  );
}

/**
 * `count` questions de `pool`, à parts égales entre les matières choisies — à
 * une question près, et une matière à sec laisse sa part aux autres.
 *
 * Le tirage se faisait sur toutes leurs questions mêlées : une matière pesait
 * sa taille, et sur six matières Pierre a joué six géographies sur dix
 * (31 décembre 2026). Sans choix, ou avec une seule, rien ne change.
 */
function tirerAPartsEgales(pool: readonly QuestionDuTirage[], theme: string | null, count: number): string[] {
  const matieres = slugsDeMatieres(theme);
  if (matieres.length < 2) return shuffled(pool).slice(0, count).map((q) => q.id);
  // Mêlées, pour que la question de trop ne tombe pas toujours sur la même.
  const piles = shuffled(matieres).map((m) => shuffled(pool.filter((q) => matchesTheme(q.types, m))));
  // Un ensemble : une question peut relever de deux des matières choisies.
  const tirees = new Set<string>();
  while (tirees.size < count && piles.some((pile) => pile.length > 0)) {
    for (const pile of piles) {
      let q = pile.pop();
      while (q && tirees.has(q.id)) q = pile.pop();
      if (q && tirees.size < count) tirees.add(q.id);
    }
  }
  return shuffled([...tirees]);
}

/**
 * Les questions des cinq dernières parties et séances de `joueurs`, la plus
 * récente d'abord — la fenêtre de non-répétition.
 *
 * Les bots n'y entrent pas : `bot:bip` est assis à toutes les tables, et ses
 * parties récentes seraient celles de tout le monde. Les parties jouées sur
 * le lot de démonstration (lib/duel/demo-questions.ts) non plus : elles
 * n'excluent jamais rien, mais occupaient des places de la fenêtre et la
 * vidaient.
 */
async function partiesRecentesDe(joueurs: readonly string[]): Promise<string[][]> {
  const humains = [...new Set(joueurs)].filter((u) => !estBot(u));
  if (humains.length === 0) return [];
  const db = getDuelDb();
  // shortcut: partie_joueur n'a pas d'index sur username, la sous-requête le parcourt ; en ajouter un (migration additive) quand la table dépassera la centaine de milliers de lignes.
  const [parties, seances] = await Promise.all([
    db
      .select({ questionIds: partie.questionIds, createdAt: partie.createdAt })
      .from(partie)
      .where(inArray(partie.id, db.select({ id: partieJoueur.partieId }).from(partieJoueur).where(inArray(partieJoueur.username, humains))))
      .orderBy(desc(partie.createdAt))
      .limit(DUEL_NO_REPEAT_LOOKBACK)
      .all(),
    db
      .select({ questionIds: soloSession.questionIds, createdAt: soloSession.createdAt })
      .from(soloSession)
      .where(inArray(soloSession.username, humains))
      .orderBy(desc(soloSession.createdAt))
      .limit(DUEL_NO_REPEAT_LOOKBACK)
      .all(),
  ]);
  return [...parties, ...seances]
    .filter((r) => !r.questionIds.some(isDemoQuestionId))
    .sort((x, y) => y.createdAt.getTime() - x.createdAt.getTime())
    .slice(0, DUEL_NO_REPEAT_SESSIONS)
    .map((r) => r.questionIds);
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
 * Le tirage de toutes les parties à plusieurs — manches de Playoffs comprises —
 * et de l'Entraînement.
 *
 * Deux protections, de force inégale :
 *
 * - `exclure`, strict : les questions des manches précédentes du même
 *   Playoffs. Une question revue d'une manche à l'autre saute aux yeux ; elle
 *   n'est reprise que si le thème n'a vraiment plus de quoi remplir la manche.
 * - la fenêtre des dernières parties et séances de `joueurs` (voir
 *   partiesRecentesDe), qui se resserre plutôt que de rendre une manche
 *   incomplète. Sans joueur nommé, elle est vide.
 */
export async function pickDuelQuestions(
  count: number,
  mode: "qcm" | "libre",
  theme: string | null,
  exclure: string[] = [],
  langue: Langue = "fr",
  joueurs: readonly string[] = [],
): Promise<string[]> {
  // Deux bases : le pool de questions appartient au contenu, la fenêtre de
  // non-répétition (partiesRecentesDe) regarde les parties récentes.
  const tout = await corpusPourLeTirage(mode, theme, langue);
  const exclues = new Set(exclure);
  const horsMatch = tout.filter((q) => !exclues.has(q.id));
  const pool = horsMatch.length >= count ? horsMatch : tout;

  const recent = await partiesRecentesDe(joueurs);

  for (let keep = recent.length; keep > 0; keep--) {
    const used = new Set(recent.slice(0, keep).flat());
    const fresh = pool.filter((q) => !used.has(q.id));
    if (fresh.length >= count) {
      return tirerAPartsEgales(fresh, theme, count);
    }
  }

  return tirerAPartsEgales(pool, theme, count);
}

/**
 * Le tirage d'une partie ou d'une séance ouverte par `hote`, et la matière
 * qu'elle annoncera.
 *
 * Le corpus pour tout le monde, invités compris, depuis le 9 décembre 2026 :
 * un invité ne jouait qu'une trentaine de questions écrites à la main
 * (lib/duel/demo-questions.ts), une règle d'avant que le corpus n'appartienne
 * à Tricky Quiz — et c'est ce petit lot que l'accueil public aurait servi.
 * Il ne sert plus qu'à un invité devant un corpus vide (un dépôt fraîchement
 * cloné, les parcours), et la partie n'a alors pas de matière : le lot n'en a
 * pas.
 */
export async function tirerPourLaPartie(
  hote: string,
  count: number,
  mode: "qcm" | "libre",
  theme: string | null,
  exclure: string[] = [],
  langue: Langue = "fr",
  autresJoueurs: readonly string[] = [],
): Promise<{ questionIds: string[]; theme: string | null }> {
  const questionIds = await pickDuelQuestions(count, mode, theme, exclure, langue, [hote, ...autresJoueurs]);
  if (questionIds.length > 0 || mode !== "qcm" || !isDemoUsername(hote)) return { questionIds, theme };
  return { questionIds: pickDemoQuestionIds(count), theme: null };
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
 *   ne s'arrête jamais est pire qu'une question revue. Deux lectures de
 *   moins au passage — par index depuis la migration 0014, mais les royales
 *   font grossir leur blob question_ids.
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
  langue: Langue = "fr",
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
  const tout = await corpusPourLeTirage(mode, theme, langue);
  return tirerAPartsEgales(
    tout.filter((q) => !posees.has(q.id)),
    theme,
    taille,
  );
}

/**
 * Raw (unshuffled — choices keep their authored order) question rows by id,
 * for every game's live state.
 *
 * Single point of resolution for both pools: ids from the demo set
 * (lib/duel/demo-questions.ts) are answered locally, everything else goes
 * through the usual quiz_question/document join. Every caller downstream —
 * the game states, the history readers, the Playoffs scoring — inherits demo
 * support for free from this one function.
 */
export async function getQuestionsByIds(ids: string[], langue: Langue = "fr"): Promise<Map<string, SessionQuestion>> {
  if (ids.length === 0) return new Map();
  const demoIds = new Set(ids.filter(isDemoQuestionId));

  const result = new Map<string, SessionQuestion>();
  for (const question of DEMO_QUESTIONS) {
    if (demoIds.has(question.id)) result.set(question.id, questionDeDemo(question, langue));
  }

  // Ce qu'on a déjà lu récemment. Le sondage repasse ici une fois par seconde
  // et par joueur pour un contenu qui ne bouge pas — voir cache-questions.ts.
  const dejaLues = questionsEnCache(ids.filter((id) => !demoIds.has(id)), langue);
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
        factCheck: quizQuestion.factCheck,
        documentId: document.id,
        documentTitle: document.title,
        documentSlug: document.slug,
      })
      .from(quizQuestion)
      .innerJoin(document, eq(document.id, quizQuestion.documentId))
      .where(inArray(quizQuestion.id, realIds))
      .all();
    const lues = langue === "fr" ? rows : await traduire(rows, langue);
    for (const row of lues) result.set(row.id, row);
    mettreEnCache(lues, langue);
  }

  return result;
}

/**
 * Des questions venues de parties de langues différentes — l'historique, les
 * erreurs —, chacune dans la sienne : une lecture par langue, recollées.
 */
export async function getQuestionsEnLangues(langueParId: ReadonlyMap<string, Langue>): Promise<Map<string, SessionQuestion>> {
  const parLangue = new Map<Langue, string[]>();
  for (const [id, langue] of langueParId) parLangue.set(langue, [...(parLangue.get(langue) ?? []), id]);
  const lues = await Promise.all([...parLangue].map(([langue, ids]) => getQuestionsByIds(ids, langue)));
  return new Map(lues.flatMap((m) => [...m]));
}

/**
 * Les questions, dans la langue d'une partie : ce que la traduction porte
 * remplace le texte français ; le reste — mode, illustration, document — ne
 * change pas.
 *
 * Une question sans traduction reste en français : une partie en anglais ne
 * la tire pas, mais une partie relue — l'historique, une question retirée de
 * la traduction depuis — doit encore s'afficher. L'astuce, elle, ne retombe
 * pas sur la française : une phrase en français sous une question anglaise
 * serait pire que rien.
 */
async function traduire(rows: SessionQuestion[], langue: Langue): Promise<SessionQuestion[]> {
  const traductions = await getDb()
    .select()
    .from(questionTraduction)
    .where(and(eq(questionTraduction.langue, langue), inArray(questionTraduction.questionId, rows.map((r) => r.id))))
    .all();
  const parId = new Map(traductions.map((t) => [t.questionId, t]));
  return rows.map((row) => {
    const t = parId.get(row.id);
    if (!t) return row;
    return {
      ...row,
      question: t.question,
      choices: t.choices ?? row.choices,
      answer: t.answer,
      choiceNotes: t.choiceNotes,
      explanation: t.explanation,
      mnemonic: t.mnemonic,
    };
  });
}
