import { eq } from "drizzle-orm";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { refereeDuel } from "@/lib/duel/arbitre";
import { DUEL_BOT_USERNAME } from "@/lib/duel/bot";
import { getDuelDb } from "@/lib/duel/db";
import type { RevealVote } from "@/lib/duel/projecteur";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import {
  type DuelPlayerSummary,
  type DuelPointsBreakdown,
  type DuelSummaryPayload,
  questionTimerSeconds,
  scoreDuel,
  tempsDeReponse,
  toPayload,
} from "@/lib/duel/scoring";
import type { Confidence } from "@/lib/quiz/confidence";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * L'état d'un duel, tel que la salle le lit — et rien de plus.
 *
 * Ce module ne décide de rien : il rassemble ce qui est déjà en base, en
 * retirant ce que le navigateur n'a pas le droit de savoir tant que la partie
 * court. Ce qui fait avancer le jeu est chez l'arbitre.
 */

/** Ce qu'une question a fait bouger : ses points moins ce que le temps a pris. */
const net = (d: { points: number; saignee: number } | undefined) => (d ? d.points - d.saignee : 0);

export interface DuelResultRow {
  question: SessionQuestion;
  hostCorrect: boolean | null;
  guestCorrect: boolean | null;
  hostMs: number | null;
  guestMs: number | null;
  /**
   * Ce que la question a rapporté, NET de la saignée — c'est-à-dire de combien
   * le score a bougé, et rien d'autre.
   *
   * Brut auparavant, sans la saignée : elle se prélève sur le score courant et
   * non sur la question, donc elle n'y figurait pas. Trois écrans en faisaient
   * la somme et annonçaient un total que la partie ne comptait pas.
   */
  hostPoints: number;
  guestPoints: number;
  /** Le score de chacun une fois cette question passée. Posé par le barème, jamais recalculé ailleurs. */
  hostTotal: number;
  guestTotal: number;
  /** How those points were arrived at — null when the answer was wrong or absent, since nothing was scored. */
  hostBreakdown: DuelPointsBreakdown | null;
  guestBreakdown: DuelPointsBreakdown | null;
  /** What each player claimed about their own answer — shown first during the reveal, before the question is even re-read. */
  hostConfidence: Confidence | null;
  guestConfidence: Confidence | null;
  /** What each player actually said. Null for answers recorded before the column existed, and for a question left unanswered. */
  hostChoice: string | null;
  guestChoice: string | null;
}

/**
 * La question telle que le navigateur a le droit de la voir pendant qu'on y
 * répond : tout sauf ce qui la résout.
 *
 * L'état envoyait la question entière, `answer` comprise. Ouvrir les outils de
 * développement suffisait donc à lire la bonne réponse avant de répondre. La
 * notation était déjà côté serveur, mais l'information, elle, circulait — et
 * un client empaqueté pour Steam est entièrement inspectable, ce qui rend le
 * problème structurel plutôt que théorique.
 *
 * La réponse, les formulations acceptées et l'explication n'arrivent qu'au
 * reveal, par DuelResultRow, une fois qu'elles ne décident plus rien.
 */
export type PlayableQuestion = Omit<
  SessionQuestion,
  "answer" | "acceptedAnswers" | "explanation" | "mnemonic" | "choiceNotes"
>;

/**
 * Ne garde que ce qui se joue.
 *
 * Recopié champ par champ plutôt que déstructuré : ajouter demain une colonne
 * qui résout la question — un indice, une réponse alternative — la ferait
 * passer toute seule par une déstructuration, et sans bruit.
 *
 * Le moyen mnémotechnique et les notes par proposition partaient malgré tout :
 * une astuce pour retenir « Le lac Tchad » le nomme, et une note qui explique
 * pourquoi une proposition est fausse désigne les autres. Ils n'arrivent
 * qu'au projecteur, avec la réponse.
 */
export function withoutSolution(q: SessionQuestion): PlayableQuestion {
  return {
    id: q.id,
    mode: q.mode,
    question: q.question,
    choices: q.choices,
    image: q.image,
    documentId: q.documentId,
    documentTitle: q.documentTitle,
    documentSlug: q.documentSlug,
  };
}

export interface DuelState {
  code: string;
  hostUsername: string;
  guestUsername: string | null;
  /** Identifiants de lib/duel/avatars.ts, null tant que le joueur n'a pas choisi (ou pour un duel antérieur aux figures). */
  hostAvatar: string | null;
  guestAvatar: string | null;
  status: "waiting" | "playing" | "finished" | "abandoned";
  mode: "qcm" | "libre";
  theme: string | null;
  hostReady: boolean;
  guestReady: boolean;
  currentIndex: number;
  totalQuestions: number;
  question: PlayableQuestion | null;
  questionStartedAtMs: number | null;
  /**
   * Depuis combien de temps cette question est ouverte, vu du serveur.
   *
   * **Une durée, et non une date.** L'écran comparait `questionStartedAtMs` à
   * son propre `Date.now()`, si bien qu'une pendule fausse décalait la phase,
   * la barre, le verrou des propositions et le temps annoncé en retour. Le
   * projecteur ne s'y prenait pas ainsi, et son commentaire disait pourquoi :
   * avec une durée, les deux machines n'ont jamais à être d'accord sur
   * l'heure. Négatif pendant le décompte et la lecture, comme le veut un
   * départ daté en avance.
   */
  questionElapsedMs: number | null;
  /** This question's own clock, stretched for its length — see questionTimerSeconds. */
  timerSeconds: number;
  myAnswered: boolean;
  /** Certainty rated — which is what commits the answer, so answered-but-unrated is a state of its own. */
  myStaked: boolean;
  /** Mes propres horodatages, tels que le serveur les a retenus — voir le chrono du mode debug. */
  myAnsweredAtMs: number | null;
  myStakedAtMs: number | null;
  opponentAnswered: boolean;
  opponentStaked: boolean;
  /** Question the shared reveal is showing, once the duel is finished. */
  revealIndex: number;
  /** Ce que chacun a demandé pour la suite du projecteur — null tant qu'il ne s'est pas prononcé. */
  myRevealVote: RevealVote | null;
  opponentRevealVote: RevealVote | null;
  /**
   * How long that question's reveal has been running, measured on the server.
   *
   * Deliberately an elapsed duration and not a timestamp: the two players are
   * on different machines whose clocks need not agree, and comparing a server
   * timestamp against a local Date.now() would offset the beats by whatever
   * that disagreement is. Each client anchors this against its own clock on
   * arrival and interpolates from there.
   */
  revealElapsedMs: number | null;
  /**
   * À quelle vitesse ce projecteur déroule ses temps, pour les DEUX écrans.
   *
   * C'était un réglage d'appareil qui divisait une horloge partagée : les deux
   * joueurs n'étaient alors jamais sur le même temps du scénario, et celui qui
   * passe à la question suivante coupait l'autre en pleine carte. Nul pour les
   * duels d'avant cette colonne, et pour le banc d'essai — on retombe alors
   * sur le réglage de l'appareil, voir lib/duel/rythme.ts.
   */
  revealTempo: string | null;
  /**
   * Null while the duel is being played — neither the score nor whether an
   * answer was right reaches the client before the end. It is all held back
   * and revealed in one go, afterwards.
   */
  summary: { host: DuelSummaryPayload; guest: DuelSummaryPayload } | null;
  results: DuelResultRow[] | null;
}


/**
 * Lit l'état d'un duel pour un joueur. N'écrit rien, jamais.
 *
 * Un test le vérifie plutôt que de s'en remettre à la relecture : appelée
 * cent fois sur une question réglée, elle ne doit pas faire tourner le duel
 * d'un cran.
 */
export async function readDuelState(
  duelId: string,
  viewerUsername: string,
  options: { avecResultats?: boolean } = {},
): Promise<DuelState | null> {
  const db = getDuelDb();
  const session = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (!session) return null;

  const question: SessionQuestion | null =
    session.status === "playing"
      ? ((await getQuestionsByIds([session.questionIds[session.currentIndex]])).get(
          session.questionIds[session.currentIndex],
        ) ?? null)
      : null;
  const limitMs = questionTimerSeconds(question, session.timerSeconds) * 1000;

  const allAnswers = await db.select().from(duelAnswer).where(eq(duelAnswer.duelSessionId, duelId)).all();
  const isHost = session.hostUsername === viewerUsername;

  let myAnswered = false;
  let myStaked = false;
  let myAnsweredAtMs: number | null = null;
  let myStakedAtMs: number | null = null;
  let opponentAnswered = false;
  let opponentStaked = false;
  let results: DuelResultRow[] | null = null;
  let scored: { host: DuelPlayerSummary; guest: DuelPlayerSummary } | null = null;

  if (session.status === "playing") {
    const currentAnswers = allAnswers.filter((a) => a.questionId === session!.questionIds[session!.currentIndex]);
    const mine = currentAnswers.find((a) => a.username === viewerUsername);
    const theirs = currentAnswers.find((a) => a.username !== viewerUsername);
    myAnswered = !!mine;
    myStaked = mine?.confidence != null;
    // Mes propres horodatages, tels que le serveur les a retenus. Ce n'est pas
    // une fuite : savoir en combien de temps j'ai répondu ne dit rien de la
    // bonne réponse. Ils servent au chrono du mode debug, qui compare ce que
    // le navigateur a vu à ce que le serveur a écrit.
    myAnsweredAtMs = mine?.answeredAtMs ?? null;
    myStakedAtMs = mine?.stakedAtMs ?? null;
    opponentAnswered = !!theirs;
    opponentStaked = theirs?.confidence != null;
  } else if (session.status === "finished" && options.avecResultats) {
    /*
     * Une seule fois, et sur demande.
     *
     * Ce bloc recompose tout le duel : les dix questions avec leur réponse et
     * leur explication, le barème de chaque joueur, le détail de chaque
     * question. Mesuré sur une partie de cinq questions, il pèse 6,5 Ko des
     * 7,1 Ko de l'état — 91 %.
     *
     * Il partait à CHAQUE sondage, une fois par seconde et par joueur,
     * pendant tout le projecteur. Or il ne change plus : la partie est finie.
     * Sur dix questions et deux minutes et demie de projecteur, cela faisait
     * près de deux mégaoctets par joueur, dont 99 % d'octets identiques — et
     * autant de passages dans scoreDuel.
     *
     * Le sondage demande donc l'état léger ; la salle réclame les résultats
     * au moment où la partie se termine, et les garde.
     */
    const byId = await getQuestionsByIds(session.questionIds);
    const limitFor = (qid: string) => questionTimerSeconds(byId.get(qid) ?? null, session!.timerSeconds) * 1000;
    scored = scoreDuel(session.questionIds, session.hostUsername, session.guestUsername, allAnswers, limitFor);

    results = session.questionIds.map((qid) => {
      const hostAnswer = allAnswers.find((a) => a.username === session!.hostUsername && a.questionId === qid);
      const guestAnswer = session!.guestUsername
        ? allAnswers.find((a) => a.username === session!.guestUsername && a.questionId === qid)
        : undefined;
      return {
        question: byId.get(qid)!,
        hostCorrect: hostAnswer?.correct ?? null,
        guestCorrect: guestAnswer?.correct ?? null,
        // Le temps du tour — l'engagement, pas le premier clic. Voir
        // tempsDeReponse dans lib/duel/scoring.ts.
        hostMs: hostAnswer ? tempsDeReponse(hostAnswer) : null,
        guestMs: guestAnswer ? tempsDeReponse(guestAnswer) : null,
        // Net, et non brut : voir DuelResultRow.hostPoints.
        hostPoints: net(scored!.host.perQuestion.get(qid)),
        guestPoints: net(scored!.guest.perQuestion.get(qid)),
        hostTotal: scored!.host.perQuestion.get(qid)?.cumul ?? 0,
        guestTotal: scored!.guest.perQuestion.get(qid)?.cumul ?? 0,
        hostBreakdown: scored!.host.perQuestion.get(qid) ?? null,
        guestBreakdown: scored!.guest.perQuestion.get(qid) ?? null,
        hostConfidence: hostAnswer?.confidence ?? null,
        guestConfidence: guestAnswer?.confidence ?? null,
        hostChoice: hostAnswer?.choice ?? null,
        guestChoice: guestAnswer?.choice ?? null,
      };
    });
  }

  return {
    code: session.code,
    hostUsername: session.hostUsername,
    guestUsername: session.guestUsername,
    hostAvatar: session.hostAvatar,
    guestAvatar: session.guestAvatar,
    status: session.status,
    mode: session.mode,
    theme: session.theme,
    hostReady: session.hostReady,
    guestReady: session.guestReady,
    currentIndex: session.currentIndex,
    totalQuestions: session.questionIds.length,
    // Amputée de sa solution : voir PlayableQuestion.
    question: question ? withoutSolution(question) : null,
    questionStartedAtMs: session.questionStartedAt?.getTime() ?? null,
    questionElapsedMs: session.questionStartedAt ? Date.now() - session.questionStartedAt.getTime() : null,
    timerSeconds: Math.round(limitMs / 1000),
    myAnswered,
    myStaked,
    myAnsweredAtMs,
    myStakedAtMs,
    opponentAnswered,
    opponentStaked,
    revealIndex: session.revealIndex,
    revealElapsedMs: session.revealStartedAt ? Date.now() - session.revealStartedAt.getTime() : null,
    revealTempo: session.revealTempo,
    myRevealVote: (isHost ? session.hostRevealVote : session.guestRevealVote) ?? null,
    // Le bot suit toujours : l'annoncer en attente ferait apparaître une
    // fenêtre pour une décision qui est déjà prise.
    opponentRevealVote:
      session.guestUsername === DUEL_BOT_USERNAME
        ? ((isHost ? session.hostRevealVote : session.guestRevealVote) ?? null)
        : ((isHost ? session.guestRevealVote : session.hostRevealVote) ?? null),
    summary: scored ? { host: toPayload(scored.host), guest: toPayload(scored.guest) } : null,
    results,
  };
}

/**
 * Arbitre puis lit — ce que faisait l'ancienne fonction unique, et ce que la
 * route de sondage veut toujours. Conservée pour que les appelants n'aient
 * pas à connaître la séparation.
 */
/**
 * Ce qu'une lecture de salle peut donner.
 *
 * Trois cas, et l'appelant n'a qu'à les traduire en codes de réponse : la
 * route ne décide de rien, elle rapporte.
 */
export type LectureDeSalle =
  | { quoi: "introuvable" }
  | { quoi: "interdit" }
  | { quoi: "etat"; etat: DuelState };

/**
 * L'état d'une salle, pour qui a le droit de la voir — et le droit se vérifie
 * D'ABORD.
 *
 * La route calculait l'état entier, puis rendait le 403 : un connecté étranger
 * au duel faisait charger les questions des autres et, avec `?resultats=1`,
 * rejouer tout leur barème, à chaque appel. Mesuré à 0,70 ms par appel en
 * SQLite local — mais c'est surtout deux allers-retours Turso en production,
 * offerts à n'importe quel compte connecté qui tape un identifiant.
 *
 * L'arbitre avait reçu cette garde et son commentaire le dit (`doitArbitrer`
 * dans lib/duel/arbitre.ts) ; la lecture, elle, était restée derrière.
 */
export async function etatPourLecteur(
  duelId: string,
  username: string,
  options: { avecResultats?: boolean } = {},
): Promise<LectureDeSalle> {
  const db = getDuelDb();
  // Une seule colonne de plus que l'identité : c'est tout ce qu'il faut pour
  // savoir si l'on continue.
  const qui = await db
    .select({ hostUsername: duelSession.hostUsername, guestUsername: duelSession.guestUsername })
    .from(duelSession)
    .where(eq(duelSession.id, duelId))
    .get();
  if (!qui) return { quoi: "introuvable" };
  if (qui.hostUsername !== username && qui.guestUsername !== username) return { quoi: "interdit" };

  const etat = await getDuelState(duelId, username, options);
  return etat ? { quoi: "etat", etat } : { quoi: "introuvable" };
}

export async function getDuelState(
  duelId: string,
  viewerUsername: string,
  options: { avecResultats?: boolean } = {},
): Promise<DuelState | null> {
  await refereeDuel(duelId, viewerUsername);
  return readDuelState(duelId, viewerUsername, options);
}

/**
 * Quitte le duel, et le ferme pour les deux.
 *
 * Seulement tant qu'il se joue. Le projecteur et le récapitulatif se lisent
 * sur un duel « finished » : le passer à « abandoned » les rendait
 * inaccessibles aux deux joueurs, et sans retour possible. Le bouton n'est pas
 * à l'écran à ce moment-là — mais une action serveur est une adresse comme une
 * autre, et c'est le raisonnement que ce fichier tient partout ailleurs.
 */
