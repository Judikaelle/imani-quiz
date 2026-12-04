import { themeRecevable } from "@/lib/quiz/matieres";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { soloAnswer, soloSession } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { DUEL_TIMER_SECONDS, nextWholeSecond, propositionRecevable, tempsRetenu } from "@/lib/duel/chrono";
import { type PlayableQuestion, withoutSolution } from "@/lib/duel/etat";
import { lectureDe } from "@/lib/duel/lecture";
import { isDemoUsername } from "@/lib/auth/demo";
import { pickDemoQuestionIds } from "@/lib/duel/demo-questions";
import { getQuestionsByIds, pickDuelQuestions } from "@/lib/duel/question-pool";
import { langueDeLaPartie, type Langue } from "@/lib/i18n/langues";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { type BilanSeance, scoreSeance } from "@/lib/solo/scoring";
import { SeanceVide } from "@/lib/solo/echec-de-creation";
import { facteurDeLecture } from "@/lib/solo/rythme";
import { choixRecevable } from "@/lib/quiz/choix";
import { type Confidence, estConfiance } from "@/lib/quiz/confidence";
import { answerMatches } from "@/lib/quiz/match";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * L'entraînement : une séance de questions, jouée seul.
 *
 * Le déroulé emprunte au duel tout ce qui a du sens seul — le tir des
 * questions, le temps de lecture avant que les propositions n'arrivent, la
 * correction côté serveur, le barème — et laisse tout le reste : pas
 * d'adversaire à attendre, pas d'arbitre, pas de projecteur.
 *
 * La différence qui compte est la correction. En duel, tout est retenu
 * jusqu'au projecteur : ni la bonne réponse, ni le verdict ne traversent le
 * réseau pendant la partie. Ici, la correction arrive tout de suite, avec
 * l'explication et l'astuce mnémotechnique — c'est l'objet du mode, et c'est
 * ce qui fait retenir. Elle n'est envoyée qu'*après* la question engagée, pas
 * avant : voir `corrigeDe`.
 */

export interface CorrigeSolo {
  bonneReponse: string;
  explication: string | null;
  astuce: string | null;
  /** Pourquoi la proposition choisie était fausse, quand le corpus le dit. */
  notePourMaReponse: string | null;
  correct: boolean;
  choix: string | null;
  points: number;
  saignee: number;
  /**
   * La grâce s'est écoulée sans certitude posée : la question s'est fermée
   * d'elle-même, comptée muette. C'est ce qui la débloque — sans arbitre ni
   * adversaire, rien d'autre ne la fermerait.
   */
  horsDelai: boolean;
}

export interface EtatSolo {
  id: string;
  total: number;
  currentIndex: number;
  theme: string | null;
  timerSeconds: number;
  question: PlayableQuestion | null;
  /**
   * Depuis combien de temps la question est ouverte, vu du serveur — une
   * durée, et non une date, comme dans les autres modes (voir
   * useHorlogePartagee). L'écran comparait une date du serveur à l'horloge du
   * navigateur : une pendule en avance d'une minute rendait chaque question
   * « hors délai » dès son arrivée. Négative pendant la lecture.
   */
  questionElapsedMs: number | null;
  /** Le menu de pause a arrêté le chrono : `questionElapsedMs` ne bouge plus. */
  enPause: boolean;
  /** Le facteur de lecture de la séance : 1, 1,5 ou 2 — voir lib/solo/rythme.ts. */
  lecture: number;
  /**
   * La proposition touchée sur la question à l'écran, tant que la certitude
   * n'est pas annoncée. Elle ne vivait que dans l'écran : rechargée, la page
   * l'oubliait (parcours de comportement du 2 décembre 2026). Rien sur sa
   * justesse.
   */
  monChoix: string | null;
  /** Posée dès que la certitude est engagée, ou la grâce écoulée — jamais avant. */
  corrige: CorrigeSolo | null;
  /** Points acquis jusqu'ici, corrigé compris. */
  points: number;
  justes: number;
  finie: boolean;
}

/** Le plus grand nombre de questions qu'une séance de rattrapage emporte d'un coup. */
export const SOLO_RATTRAPAGE_MAX = 20;

/**
 * Une séance bâtie sur des questions imposées — celles qu'on a ratées.
 *
 * L'écran « Mes erreurs » se lisait sans se jouer. Or relire une réponse
 * donne surtout l'impression de la connaître : c'est de se la rappeler qui
 * l'ancre. Le jeu possédait déjà la machine à se rappeler, il lui manquait
 * cette porte.
 *
 * Les identifiants viennent de l'appelant et ne sont pas retirés au hasard :
 * on garde donc l'ordre reçu, et on borne pour qu'une longue liste d'erreurs
 * ne fasse pas une séance interminable — le reste attendra la prochaine.
 *
 * Le mode debug s'en sert aussi, pour jouer une question précise : `debug`
 * tient alors la séance hors des statistiques et de la liste des séances.
 */
export async function creerSeanceSurQuestions(
  username: string,
  questionIds: string[],
  options: { timerSeconds?: number; lecture?: number; debug?: boolean; langue?: Langue } = {},
): Promise<{ id: string }> {
  const retenues = questionIds.slice(0, SOLO_RATTRAPAGE_MAX);
  if (retenues.length === 0) throw new Error("Aucune erreur à rejouer.");

  const db = getDuelDb();
  const seance = await db
    .insert(soloSession)
    .values({
      username,
      questionIds: retenues,
      theme: null,
      timerSeconds: options.timerSeconds ?? DUEL_TIMER_SECONDS,
      lecture: options.lecture ?? null,
      questionStartedAt: nextWholeSecond(Date.now() + (await lectureDeLaQuestion(retenues[0], options.lecture, options.langue))),
      debug: options.debug ?? false,
      langue: options.langue ?? "fr",
    })
    .returning()
    .get();
  return { id: seance.id };
}

/**
 * Combien de temps l'énoncé de cette question reste seul à l'écran.
 *
 * Même règle qu'en duel, et la même fonction : la longueur de l'énoncé décide.
 * Le navigateur l'applique au même texte et tombe sur le même instant.
 */
async function lectureDeLaQuestion(questionId: string | undefined, lecture?: number | null, langue: Langue = "fr"): Promise<number> {
  const facteur = facteurDeLecture(lecture);
  if (!questionId) return lectureDe("", facteur);
  return lectureDe((await getQuestionsByIds([questionId], langue)).get(questionId)?.question ?? "", facteur);
}

export async function creerSeance(
  username: string,
  options: { count: number; theme: string | null; timerSeconds?: number; lecture?: number; langue?: Langue },
): Promise<{ id: string }> {
  const count = Math.min(50, Math.max(1, Math.floor(options.count)));
  // Comme en duel : un compte de démonstration ne touche jamais
  // quiz_question, son pool est écrit en dur. Sans cette bascule, l'unique
  // façon de faire tourner le jeu sans le corpus de Hyphe — celle du
  // démarrage rapide — n'ouvrait aucune séance. Le pool local n'étant pas
  // thématisé, la matière est laissée tomber plutôt que refusée.
  const demo = isDemoUsername(username);
  const theme = demo ? null : themeRecevable(options.theme);
  const langue: Langue = options.langue ?? "fr";
  const questionIds = demo ? pickDemoQuestionIds(count) : await pickDuelQuestions(count, "qcm", theme, [], langue);
  // Une erreur à elle : l'action la reconnaît et la rend en refus, que
  // l'écran peut dire (lib/solo/echec-de-creation.ts).
  if (questionIds.length === 0) throw new SeanceVide();

  const db = getDuelDb();
  const seance = await db
    .insert(soloSession)
    .values({
      username,
      questionIds,
      theme,
      timerSeconds: options.timerSeconds ?? DUEL_TIMER_SECONDS,
      lecture: options.lecture ?? null,
      // Le départ est daté en avance, comme en duel : l'énoncé s'écrit
      // pendant ce temps, les propositions arrivent à zéro avec le chrono.
      questionStartedAt: nextWholeSecond(Date.now() + (await lectureDeLaQuestion(questionIds[0], options.lecture, langue))),
      langue,
    })
    .returning()
    .get();
  return { id: seance.id };
}

/** La séance d'un joueur, ou rien — une séance n'appartient qu'à qui la joue. */
async function seancePour(id: string, username: string) {
  return getDuelDb()
    .select()
    .from(soloSession)
    .where(and(eq(soloSession.id, id), eq(soloSession.username, username)))
    .get();
}

type Seance = NonNullable<Awaited<ReturnType<typeof seancePour>>>;


/**
 * Depuis combien de temps la question court, vu du serveur — arrêté à
 * l'instant de la pause tant qu'elle dure. Null avant tout départ.
 */
function ecouleDe(seance: Pick<Seance, "questionStartedAt" | "pauseDepuis">): number | null {
  if (!seance.questionStartedAt) return null;
  return (seance.pauseDepuis?.getTime() ?? Date.now()) - seance.questionStartedAt.getTime();
}

/**
 * Arrête le chrono, depuis le menu de pause.
 *
 * Seulement sur une question qui court encore : engagée ou passée la grâce,
 * elle est déjà corrigée et plus rien ne dépend du temps. Pendant la lecture
 * aussi — l'énoncé s'arrête avec le reste.
 */
export async function pauseSolo(id: string, username: string): Promise<void> {
  const seance = await seancePour(id, username);
  if (!seance || seance.finishedAt || seance.pauseDepuis) return;
  const ecoule = ecouleDe(seance);
  if (ecoule === null) return;
  const questionId = seance.questionIds[seance.currentIndex];
  const question = (await getQuestionsByIds([questionId], langueDeLaPartie(seance))).get(questionId) ?? null;
  if (!propositionRecevable(ecoule, questionTimerSeconds(question, seance) * 1000)) return;
  const db = getDuelDb();
  const engagee = await db
    .select({ confidence: soloAnswer.confidence })
    .from(soloAnswer)
    .where(and(eq(soloAnswer.soloSessionId, id), eq(soloAnswer.questionId, questionId)))
    .get();
  if (engagee?.confidence != null) return;
  await db
    .update(soloSession)
    .set({ pauseDepuis: new Date() })
    .where(and(eq(soloSession.id, id), isNull(soloSession.pauseDepuis), eq(soloSession.currentIndex, seance.currentIndex)))
    .run();
}

/**
 * Relance le chrono : le départ recule de la durée de la pause, et le temps
 * écoulé reprend où il s'était figé. Le départ est rangé à la seconde ; on
 * arrondit vers la suite, en faveur de qui joue.
 */
export async function reprendreSolo(id: string, username: string): Promise<void> {
  const seance = await seancePour(id, username);
  if (!seance || !seance.pauseDepuis) return;
  const ecoule = ecouleDe(seance);
  await getDuelDb()
    .update(soloSession)
    .set({
      pauseDepuis: null,
      ...(ecoule === null ? {} : { questionStartedAt: nextWholeSecond(Date.now() - ecoule) }),
    })
    .where(and(eq(soloSession.id, id), eq(soloSession.currentIndex, seance.currentIndex)))
    .run();
}

/**
 * Enregistre une proposition. Corrigée ici, comme en duel : le navigateur ne
 * sait pas ce qui est juste, et n'a aucune raison de le savoir avant d'avoir
 * engagé sa certitude.
 */
export async function repondreSolo(
  id: string,
  username: string,
  questionId: string,
  choice: string,
  annonceMs?: number,
): Promise<void> {
  const db = getDuelDb();
  const seance = await seancePour(id, username);
  if (!seance || seance.finishedAt) return;
  if (seance.questionIds[seance.currentIndex] !== questionId) return;

  // Le menu de pause couvre l'écran : rien ne s'y joue.
  if (seance.pauseDepuis) return;
  const question = (await getQuestionsByIds([questionId], langueDeLaPartie(seance))).get(questionId);
  if (!question || !seance.questionStartedAt) return;
  // Personne en face ici, mais la ligne part en base et dans chaque
  // sauvegarde : voir choixRecevable.
  if (!choixRecevable(question, choice)) return;
  const limitMs = questionTimerSeconds(question, seance) * 1000;
  const serveurMs = ecouleDe(seance)!;
  // Passé le chrono, la saignée court et la question reste jouable, comme en
  // duel : la refuser ici figeait l'écran de qui n'avait rien choisi à temps.
  if (!propositionRecevable(serveurMs, limitMs)) return;

  const correct =
    question.mode === "qcm"
      ? choice === question.answer
      : answerMatches(choice, question.answer, question.acceptedAnswers);
  const answeredAtMs = Math.min(limitMs, borne(annonceMs, serveurMs));

  // Changer d'avis remplace la ligne, tant que la certitude n'est pas posée :
  // c'est elle qui engage, exactement comme en duel. L'unicité sur
  // (séance, question) est ce qui donne son sens au `onConflict`.
  await db
    .insert(soloAnswer)
    .values({ soloSessionId: id, questionId, correct, choice, answeredAtMs, confidence: null })
    .onConflictDoUpdate({
      target: [soloAnswer.soloSessionId, soloAnswer.questionId],
      set: { correct, choice, answeredAtMs },
      where: isNull(soloAnswer.confidence),
    })
    .run();
}

/** Le temps annoncé par le navigateur, borné par ce que le serveur a vu — la règle de tous les modes. */
const borne = tempsRetenu;

/**
 * Engage la réponse. C'est ce geste qui ferme la question et déclenche la
 * correction — et c'est lui que le chrono date.
 *
 * Mêmes gardes que repondreSolo juste au-dessus, et pour la même raison : le
 * solo n'a pas d'adversaire à léser, mais il a une courbe de calibration, et
 * c'est même tout son objet. Sans la garde sur la question courante, une
 * annonce pouvait être posée sur un tour déjà corrigé — donc en connaissant
 * le verdict — et sans `confidence IS NULL`, révisée autant de fois qu'on
 * voulait. Une calibration mesurée sur des annonces d'après coup ne mesure
 * rien.
 */
export async function engagerSolo(
  id: string,
  username: string,
  questionId: string,
  confidence: Confidence,
  annonceMs?: number,
): Promise<void> {
  // Voir estConfiance : la calibration compte sur l'un des cinq niveaux.
  if (!estConfiance(confidence)) return;
  const db = getDuelDb();
  const seance = await seancePour(id, username);
  if (!seance || seance.finishedAt) return;
  if (seance.questionIds[seance.currentIndex] !== questionId) return;
  if (seance.pauseDepuis) return;
  const serveurMs = ecouleDe(seance);
  // Une fois la grâce passée, la question s'est corrigée d'elle-même (voir
  // lireSeance) : une annonce arrivée après serait posée en connaissant le
  // verdict.
  if (serveurMs !== null) {
    const question = (await getQuestionsByIds([questionId], langueDeLaPartie(seance))).get(questionId) ?? null;
    if (!propositionRecevable(serveurMs, questionTimerSeconds(question, seance) * 1000)) return;
  }
  const stakedAtMs = serveurMs !== null ? borne(annonceMs, serveurMs) : null;

  await db
    .update(soloAnswer)
    .set({ confidence, stakedAtMs })
    .where(
      and(
        eq(soloAnswer.soloSessionId, id),
        eq(soloAnswer.questionId, questionId),
        isNull(soloAnswer.confidence),
      ),
    )
    .run();
}

/** Passe à la question suivante, ou referme la séance s'il n'y en a plus. */
/**
 * Passe à la question suivante — depuis `depuis`, la question où l'on a
 * cliqué. Les gestes se mettent en file (components/solo/solo-play.tsx) : huit
 * clics rapides sur « Question suivante » avançaient de huit questions, et la
 * séance finissait à 0 sur 5 (parcours de comportement du 2 décembre 2026).
 * Un clic venu d'une question déjà quittée ne fait plus rien.
 */
export async function suivanteSolo(id: string, username: string, depuis?: number): Promise<void> {
  const db = getDuelDb();
  const seance = await seancePour(id, username);
  if (!seance || seance.finishedAt) return;
  if (depuis !== undefined && depuis !== seance.currentIndex) return;

  const suivant = seance.currentIndex + 1;
  if (suivant >= seance.questionIds.length) {
    await db.update(soloSession).set({ finishedAt: new Date() }).where(eq(soloSession.id, id)).run();
    return;
  }
  await db
    .update(soloSession)
    .set({
      currentIndex: suivant,
      pauseDepuis: null,
      questionStartedAt: nextWholeSecond(Date.now() + (await lectureDeLaQuestion(seance.questionIds[suivant], seance.lecture, langueDeLaPartie(seance)))),
    })
    .where(and(eq(soloSession.id, id), eq(soloSession.currentIndex, seance.currentIndex)))
    .run();
}

/** Referme la séance avant la fin — ce qui est joué reste acquis. */
export async function abandonnerSolo(id: string, username: string): Promise<void> {
  const seance = await seancePour(id, username);
  if (!seance || seance.finishedAt) return;
  await getDuelDb().update(soloSession).set({ finishedAt: new Date() }).where(eq(soloSession.id, id)).run();
}

/**
 * Le corrigé d'une question, une fois la certitude engagée.
 *
 * Rien de tout cela ne part avant : la bonne réponse, l'astuce et les notes
 * par proposition nomment toutes la solution, et les envoyer d'avance
 * reviendrait à l'écrire dans la page.
 */
function corrigeDe(
  question: SessionQuestion,
  reponse: { correct: boolean; choice: string | null } | undefined,
  points: number,
  saignee: number,
  horsDelai: boolean,
): CorrigeSolo {
  const notes = question.choiceNotes as Record<string, string> | null | undefined;
  return {
    bonneReponse: question.answer,
    explication: question.explanation ?? null,
    astuce: question.mnemonic ?? null,
    notePourMaReponse: reponse?.choice && notes ? (notes[reponse.choice] ?? null) : null,
    correct: reponse?.correct ?? false,
    choix: reponse?.choice ?? null,
    points,
    saignee,
    horsDelai,
  };
}

export async function lireSeance(id: string, username: string): Promise<EtatSolo | null> {
  const seance = await seancePour(id, username);
  if (!seance) return null;

  const reponses = await getDuelDb().select().from(soloAnswer).where(eq(soloAnswer.soloSessionId, id)).all();
  const questions = await getQuestionsByIds(seance.questionIds, langueDeLaPartie(seance));
  const limitMsDe = (qid: string) => questionTimerSeconds(questions.get(qid) ?? null, seance) * 1000;

  const questionId = seance.questionIds[seance.currentIndex];
  const question = questions.get(questionId) ?? null;
  const mienne = reponses.find((r) => r.questionId === questionId);
  const engagee = mienne?.confidence != null;
  // Sans arbitre, c'est la lecture qui constate la fermeture : la grâce
  // écoulée, la question est réglée, certitude posée ou non.
  const ecoule = ecouleDe(seance);
  const horsDelai = !engagee && ecoule !== null && !propositionRecevable(ecoule, limitMsDe(questionId));
  const reglee = engagee || horsDelai;

  const bilan = scoreSeance(
    // Seules les questions réglées comptent. Celles à venir n'ont pas à peser
    // comme des silences dans le score en cours — et celle qu'on est en train
    // de jouer non plus : comptée d'avance comme une grâce entière, elle
    // faisait tomber l'en-tête à zéro à chaque nouvelle question.
    seance.questionIds.slice(0, seance.currentIndex + (reglee ? 1 : 0)),
    reponses.filter((r) => r.confidence !== null),
    limitMsDe,
  );
  const detail = bilan.detail.get(questionId);

  return {
    id: seance.id,
    total: seance.questionIds.length,
    currentIndex: seance.currentIndex,
    theme: seance.theme,
    timerSeconds: questionTimerSeconds(question, seance),
    question: question ? withoutSolution(question, seance.id) : null,
    questionElapsedMs: ecoule,
    enPause: seance.pauseDepuis !== null,
    lecture: facteurDeLecture(seance.lecture),
    monChoix: !reglee ? (mienne?.choice ?? null) : null,
    corrige:
      reglee && question
        ? // Hors délai, une proposition choisie mais jamais engagée ne compte
          // pas : c'est la certitude qui engage, et le barème l'a déjà comptée
          // muette.
          corrigeDe(question, engagee ? mienne : undefined, detail?.points ?? 0, detail?.saignee ?? 0, horsDelai)
        : null,
    points: bilan.points,
    justes: bilan.justes,
    finie: seance.finishedAt !== null,
  };
}

export interface RecapSolo extends BilanSeance {
  total: number;
  theme: string | null;
  lignes: { question: SessionQuestion; correct: boolean; choix: string | null; confidence: Confidence | null; points: number }[];
}

export async function recapSeance(id: string, username: string): Promise<RecapSolo | null> {
  const seance = await seancePour(id, username);
  if (!seance) return null;

  const reponses = await getDuelDb().select().from(soloAnswer).where(eq(soloAnswer.soloSessionId, id)).all();
  const questions = await getQuestionsByIds(seance.questionIds, langueDeLaPartie(seance));
  const bilan = scoreSeance(
    seance.questionIds,
    reponses.filter((r) => r.confidence !== null),
    (qid) => questionTimerSeconds(questions.get(qid) ?? null, seance) * 1000,
  );

  // En pleine séance, le récap ne corrige que ce qui est réglé : les questions
  // passées, et celle à l'écran une fois sa certitude annoncée. Il s'ouvrait
  // avant la fin et donnait toutes les réponses (audit du 1er décembre 2026).
  const enCours = seance.questionIds[seance.currentIndex];
  const reglees = seance.finishedAt
    ? seance.questionIds
    : seance.questionIds.slice(
        0,
        seance.currentIndex + (reponses.some((r) => r.questionId === enCours && r.confidence !== null) ? 1 : 0),
      );

  return {
    ...bilan,
    total: seance.questionIds.length,
    theme: seance.theme,
    lignes: reglees.flatMap((qid) => {
      const question = questions.get(qid);
      if (!question) return [];
      const r = reponses.find((x) => x.questionId === qid);
      return [
        {
          question,
          correct: r?.correct ?? false,
          choix: r?.choice ?? null,
          confidence: r?.confidence ?? null,
          points: (bilan.detail.get(qid)?.points ?? 0) - (bilan.detail.get(qid)?.saignee ?? 0),
        },
      ];
    }),
  };
}

/** Les dernières séances, pour l'écran de configuration. */
export interface SeanceListee {
  id: string;
  total: number;
  /** Les matières de la séance, à la convention de la colonne : null pour tout le corpus. */
  theme: string | null;
  createdAt: Date;
  finishedAt: Date | null;
  /** Combien de questions ont reçu une réponse, et combien étaient justes. */
  repondues: number;
  justes: number;
}

/**
 * Les dernières séances, avec ce qu'elles ont donné.
 *
 * La liste disait « 10 questions » et la date, rien de plus : de quoi savoir
 * qu'on a joué, pas comment. Or c'est précisément ce qu'on vient voir en
 * ouvrant l'écran — l'écart entre deux séances est ce qui donne envie d'en
 * relancer une.
 *
 * Le compte se fait sur `solo_answer` et non par `recapSeance` : le bilan
 * complet relit les questions pour rejouer le barème, ce qui vaut pour UNE
 * séance qu'on ouvre, pas pour cinq lignes de liste. Ici deux colonnes
 * suffisent, et une seule requête les rapporte toutes.
 */
export async function listerSeances(username: string, limite = 6): Promise<SeanceListee[]> {
  const db = getDuelDb();
  const seances = await db
    .select()
    .from(soloSession)
    // Une question jouée depuis le debug n'est pas une séance qu'on a faite.
    .where(and(eq(soloSession.username, username), eq(soloSession.debug, false)))
    .orderBy(desc(soloSession.createdAt))
    .limit(limite)
    .all();
  if (seances.length === 0) return [];

  const reponses = await db
    .select({ soloSessionId: soloAnswer.soloSessionId, correct: soloAnswer.correct })
    .from(soloAnswer)
    .where(
      inArray(
        soloAnswer.soloSessionId,
        seances.map((s) => s.id),
      ),
    )
    .all();

  const parSeance = new Map<string, { repondues: number; justes: number }>();
  for (const r of reponses) {
    const compte = parSeance.get(r.soloSessionId) ?? { repondues: 0, justes: 0 };
    compte.repondues += 1;
    if (r.correct) compte.justes += 1;
    parSeance.set(r.soloSessionId, compte);
  }

  return seances.map((s) => ({
    id: s.id,
    total: s.questionIds.length,
    theme: s.theme,
    createdAt: s.createdAt,
    finishedAt: s.finishedAt,
    ...(parSeance.get(s.id) ?? { repondues: 0, justes: 0 }),
  }));
}
