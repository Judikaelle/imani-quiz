import type { DuelPointsBreakdown, DuelSummaryPayload } from "@/lib/duel/scoring";
import type { Confidence } from "@/lib/quiz/confidence";
import type { SessionQuestion } from "@/lib/quiz/queries";
import { ordreServi } from "@/lib/quiz/ordre-servi";

/**
 * Les formes de l'état d'un duel, et la question telle qu'on la joue.
 *
 * Le duel est retiré depuis le 4 octobre 2026 : on joue à deux dans le
 * Multijoueur. Ce qui le lisait en base, l'arbitre et les écrans sont partis
 * avec lui. Restent ici deux choses qui lui survivent :
 *
 * - `PlayableQuestion` et `withoutSolution`, que toutes les parties
 *   emploient pour ne pas envoyer la réponse avant l'heure ;
 * - les types de l'état et du projecteur, que lit le projecteur du duel
 *   (components/quiz/duel-reveal.tsx) — gardé pour le Banc d'essai, qui le
 *   règle sur des parties fabriquées.
 */

/** Ce que chacun a demandé pour la suite du projecteur. */
export type RevealVote = "suite" | "recap";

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
 *
 * Les propositions sont mélangées ici, d'après `graine` — l'identifiant de la
 * partie ou de la séance —, et non dans l'ordre du corpus, qui met la bonne
 * en tête (lib/quiz/ordre-servi.ts).
 */
export function withoutSolution(q: SessionQuestion, graine: string): PlayableQuestion {
  return {
    id: q.id,
    mode: q.mode,
    question: q.question,
    choices: q.choices && ordreServi(q.choices, graine, q.id),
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
  /** Identifiants de l'ancienne galerie d'emoji, ou une figure encodée (lib/figure/figure.ts) ; null pour un duel antérieur aux figures. */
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
  /** This question's clock: the one set for the session — see questionTimerSeconds. */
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
