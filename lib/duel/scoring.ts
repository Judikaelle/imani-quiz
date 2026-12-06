import { DUEL_STAKE_GRACE_SECONDS, limiteEnMs, SANS_LIMITE } from "@/lib/duel/chrono";
import type { Confidence } from "@/lib/quiz/confidence";
import type { SessionQuestion } from "@/lib/quiz/queries";

/** Ce qu'il faut savoir d'une partie pour connaître le chrono de ses questions. */
export interface ReglageDuChrono {
  timerSeconds: number;
  /** La version du chrono (`CHRONO_ACTUEL`), nulle sur les parties d'avant le 30 septembre 2026. */
  chronoVersion: number | null;
}

/**
 * Combien de temps une question reste ouverte, en secondes : le temps réglé,
 * ni plus ni moins — sur les parties d'aujourd'hui.
 *
 * LE CHRONO S'ÉTIRAIT, ET RIEN NE LE DISAIT. Une seconde de plus par quinze
 * caractères au-delà de quatre-vingt-dix — énoncé et propositions comptés —,
 * trois pour une image, jusqu'à deux fois et demie la base : réglé à 10 s, un
 * chrono en durait 15 ou 25 sur les questions un peu longues, c'est-à-dire la
 * plupart de celles du corpus. On réglait une durée et on en jouait une autre.
 *
 * La lecture n'y perd pas : l'énoncé a sa propre phase AVANT le chrono, qui
 * suit sa longueur (`lectureDe`, lib/duel/lecture.ts). Le temps réglé est
 * celui de la réponse, et il vaut pour toutes les questions.
 *
 * LES PARTIES D'AVANT GARDENT LEUR CHRONO ÉTIRÉ, ET C'EST UNE AFFAIRE DE
 * SCORES. Aucun score n'est enregistré : l'historique, le bilan et les
 * Playoffs rejouent le barème à la lecture, avec ce chrono — et la saignée en
 * dépend. Changer la formule pour toutes aurait réécrit, sans trace, les
 * scores de toutes les parties déjà jouées, et jusqu'au vainqueur d'une
 * manche de Playoffs en cours. Chaque partie porte donc sa version
 * (`chrono_version`), et c'est la partie ENTIÈRE qu'on passe ici, pour
 * qu'aucun appel ne puisse l'oublier.
 */
export function questionTimerSeconds(question: SessionQuestion | null, partie: ReglageDuChrono): number {
  // Sans limite, rien à étirer : un chrono étiré de zéro en ferait un vrai.
  if (partie.timerSeconds === SANS_LIMITE) return SANS_LIMITE;
  if (partie.chronoVersion !== null && partie.chronoVersion >= 2) return partie.timerSeconds;
  return chronoEtire(question, partie.timerSeconds);
}

/** La limite de CETTE question, en millisecondes — l'infini quand la partie est sans limite. */
export function questionLimitMs(question: SessionQuestion | null, partie: ReglageDuChrono): number {
  return limiteEnMs(questionTimerSeconds(question, partie));
}

/**
 * Le chrono des parties d'avant le 30 septembre 2026 : allongé d'une seconde
 * tous les quinze caractères au-delà de quatre-vingt-dix, de trois pour une
 * image, jusqu'à deux fois et demie la base. Figé : ces parties se relisent
 * avec lui, pour toujours.
 */
function chronoEtire(question: SessionQuestion | null, baseSeconds: number): number {
  if (!question) return baseSeconds;
  const chars = question.question.length + (question.choices ?? []).reduce((n, c) => n + c.length, 0);
  const lecture = Math.max(0, Math.ceil((chars - 90) / 15));
  const extra = lecture + (question.image ? 3 : 0);
  return Math.min(baseSeconds + extra, Math.round(baseSeconds * 2.5));
}

/**
 * Le barème.
 *
 * Des entiers, et rien d'autre : un joueur doit pouvoir suivre son propre
 * score de tête. L'ancien barème empilait des multiplicateurs — une base de
 * dix, une prime de vitesse jusqu'à dix, le tout multiplié par la série puis
 * par la certitude — et personne ne pouvait dire d'où venaient ses points.
 */
export const DUEL_POINTS_BASE = 5;
/** Ce qu'ajoute une bonne réponse, par-dessus la base que toute question rapporte. */
export const DUEL_POINTS_CORRECT = 5;
/** Au plus rapide des deux, et seulement si les deux ont juste. */
export const DUEL_SPEED_BONUS = 1;
/** La série plafonne : une longue course ne doit pas décider seule d'un duel. */
export const DUEL_COMBO_MAX_BONUS = 4;

/**
 * Ce que l'annonce vaut, selon qu'elle se vérifie ou non.
 *
 * La punition croît plus vite que la récompense — c'est ce qui donne à chaque
 * cran une plage de certitude où il est le meilleur choix. Avec une échelle
 * symétrique, les cinq crans se croisaient tous à cinquante pour cent et la
 * stratégie optimale se réduisait à deux : tout ou rien.
 *
 * Se tromper les yeux fermés efface la base entière. C'est le seul cas où une
 * question ne rapporte rien du tout.
 */
export const CONFIDENCE_BONUS_CORRECT: Record<Confidence, number> = {
  low: -2,
  unsure: -1,
  medium: 0,
  high: 1,
  certain: 2,
};

export const CONFIDENCE_BONUS_WRONG: Record<Confidence, number> = {
  low: 2,
  unsure: 1,
  medium: 0,
  high: -2,
  certain: -5,
};

/** Un tic de saignée toutes les trois secondes, une fois le chrono passé. */
export const SAIGNEE_INTERVAL_MS = 3_000;
/** Le montant du tic monte d'un point tous les trois tics. */
export const SAIGNEE_TICS_PAR_PALIER = 3;

/**
 * Ce que coûte le temps qui coule après le chrono.
 *
 * Le chrono ne ferme plus la question : il commence à manger le score. Les
 * premières secondes restent presque gratuites — on peut réfléchir six
 * secondes de plus pour trois points — puis la chute s'accélère et devient
 * intenable. Trois secondes de retard valent 1 point, neuf en valent 3,
 * dix-huit en valent 9, vingt-sept en valent 18.
 *
 * La question se ferme quand le joueur n'a plus rien à perdre.
 */
export function saigneePour(retardMs: number): number {
  const tics = Math.max(0, Math.floor(retardMs / SAIGNEE_INTERVAL_MS));
  let total = 0;
  for (let i = 1; i <= tics; i++) total += Math.ceil(i / SAIGNEE_TICS_PAR_PALIER);
  return total;
}

/** Le bonus d'une série, appliqué à la réponse qui la complète. */
export function comboBonus(combo: number): number {
  return Math.min(Math.max(0, combo - 1), DUEL_COMBO_MAX_BONUS);
}

/**
 * Le détail d'une question, terme à terme.
 *
 * Chaque champ existe pour être montré : le projecteur doit pouvoir dire d'où
 * vient chaque point, et pourquoi une annonce a coûté quatre points plutôt
 * que d'afficher un total qu'on ne peut que croire.
 */
export interface DuelPointsBreakdown {
  /** Ce que toute question rapporte, réponse juste ou non. */
  base: number;
  correct: boolean;
  /** Ce qu'ajoute une bonne réponse. */
  correctBonus: number;
  confidence: Confidence | null;
  /** Ce que l'annonce a valu — négatif quand elle ne s'est pas vérifiée. */
  confidenceBonus: number;
  /** Le point du plus rapide, quand les deux ont juste. */
  speedBonus: number;
  /** Longueur de la série que cette réponse complète, elle comprise. */
  combo: number;
  comboBonus: number;
  answeredAtMs: number | null;
  limitMs: number;
  /** Retard sur le chrono, en millisecondes — zéro si la réponse est arrivée à temps. */
  retardMs: number;
  /** Points mangés par le temps, prélevés sur le score courant et non sur la question. */
  saignee: number;
  /** Total de la question, hors saignée. Jamais négatif : le pire cas efface la base. */
  points: number;
}

/**
 * Une question notée, dans le fil d'une partie.
 *
 * `cumul` est ce que le barème ne peut pas savoir seul : le score qu'on a une
 * fois cette question passée. Il est posé par scorePlayer, qui parcourt les
 * questions dans l'ordre — le seul endroit où la saignée, prélevée sur le
 * score et non sur la question, puisse être retranchée.
 *
 * Il existe parce que trois écrans le refaisaient chacun de leur côté, à
 * partir de `points` seuls : le tableau du projecteur, la courbe et la liste
 * du récapitulatif annonçaient un total que la partie ne comptait pas.
 */
export interface DuelQuestionRecord extends DuelPointsBreakdown {
  /** Le score après cette question, saignée comprise. Jamais négatif. */
  cumul: number;
}

export interface QuestionPointsInput {
  correct: boolean;
  confidence: Confidence | null;
  /** Longueur de la série, cette réponse comprise. Zéro si la question n'a pas été répondue. */
  combo: number;
  /** Vrai quand les deux ont juste et que celui-ci a répondu le premier. */
  speedBonus: boolean;
  answeredAtMs: number | null;
  /**
   * Quand le tour a été engagé — la certitude posée, ou le chrono qui ferme.
   *
   * C'est lui que la saignée regarde, et non le moment de la proposition : le
   * chrono court jusqu'à l'engagement. Absent (réponses d'avant la colonne),
   * on retombe sur le temps de réponse, ce qui rend la saignée nulle — comme
   * elle l'était alors.
   */
  stakedAtMs?: number | null;
  limitMs: number;
}

export function questionPoints({
  correct,
  confidence,
  combo,
  speedBonus,
  answeredAtMs,
  stakedAtMs,
  limitMs,
}: QuestionPointsInput): DuelPointsBreakdown {
  const bareme = correct ? CONFIDENCE_BONUS_CORRECT : CONFIDENCE_BONUS_WRONG;
  const confidenceBonus = confidence ? bareme[confidence] : 0;
  const correctBonus = correct ? DUEL_POINTS_CORRECT : 0;
  const vitesse = speedBonus ? DUEL_SPEED_BONUS : 0;
  const serie = correct ? comboBonus(combo) : 0;
  const engageMs = stakedAtMs ?? answeredAtMs;
  // Sans limite, aucun retard : l'infini moins l'infini ferait une saignée NaN.
  const retardMs = engageMs === null || !Number.isFinite(limitMs) ? 0 : Math.max(0, engageMs - limitMs);
  return {
    base: DUEL_POINTS_BASE,
    correct,
    correctBonus,
    confidence,
    confidenceBonus,
    speedBonus: vitesse,
    combo,
    comboBonus: serie,
    answeredAtMs,
    limitMs,
    retardMs,
    saignee: saigneePour(retardMs),
    points: DUEL_POINTS_BASE + correctBonus + confidenceBonus + vitesse + serie,
  };
}

export interface DuelPlayerSummary {
  points: number;
  correct: number;
  answered: number;
  bestCombo: number;
  /** Mean response time over the questions actually answered — null if none were. */
  averageMs: number | null;
  /** Questions this player answered before the other (regardless of who was right). */
  fastest: number;
  /** How each question's points were arrived at, keyed by question id — drives the reveal's scoring panel. */
  perQuestion: Map<string, DuelQuestionRecord>;
}

export interface ScorableAnswer {
  username: string;
  questionId: string;
  correct: boolean;
  answeredAtMs: number;
  stakedAtMs?: number | null;
  confidence: Confidence | null;
}

/**
 * Le temps de réponse d'un tour : celui de l'engagement, pas celui du clic
 * sur la proposition.
 *
 * C'est le geste qui compte le tour pour terminé. Cliquer une proposition ne
 * l'est pas — on peut encore en changer, et le chrono continue de courir
 * jusqu'à ce qu'on annonce sa certitude. Départager deux joueurs sur le
 * premier clic revenait à chronométrer une hésitation plutôt qu'une réponse.
 *
 * Repli sur le clic de proposition pour les réponses écrites avant que
 * stakedAtMs n'existe : c'était alors la seule date disponible.
 */
export function tempsDeReponse(a: { answeredAtMs: number; stakedAtMs?: number | null }): number {
  return a.stakedAtMs ?? a.answeredAtMs;
}

function emptySummary(): DuelPlayerSummary {
  return { points: 0, correct: 0, answered: 0, bestCombo: 0, averageMs: null, fastest: 0, perQuestion: new Map() };
}

/**
 * Parcourt les questions dans leur ordre, qui est le seul où une série ait un
 * sens — et où la saignée puisse être plafonnée par ce qui reste à perdre.
 *
 * Le score se tient au fil de l'eau : la saignée d'une question est prélevée
 * sur ce qu'on avait avant elle, jamais au-delà. C'est ce qui fait qu'un total
 * ne descend pas sous zéro, et que la question se ferme quand il l'atteint.
 */
export function scorePlayer(
  questionIds: string[],
  answers: ScorableAnswer[],
  limitMsFor: (questionId: string) => number,
  gagneLaVitesse: (questionId: string) => boolean,
): DuelPlayerSummary {
  const byQuestion = new Map(answers.map((a) => [a.questionId, a]));
  const summary = emptySummary();
  const times: number[] = [];
  let run = 0;

  for (const qid of questionIds) {
    const answer = byQuestion.get(qid);
    const limitMs = limitMsFor(qid);

    // Une question laissée sans réponse ne rapporte RIEN, et le temps y
    // décompte comme partout ailleurs : personne n'ayant engagé, le chrono a
    // couru jusqu'au bout de la grâce, et c'est ce retard-là que la saignée
    // prélève.
    //
    // Pas même la base. Elle était due quand même, et c'est ce qui posait un
    // plancher à cinq points : une fois dessus, chaque silence reprenait ces
    // cinq points et les rendait aussitôt — donc ne coûtait plus rien. Une
    // partie réelle l'a montré, dix questions dont sept muettes : vingt-cinq
    // points repris à la première, puis six silences gratuits. La base
    // récompense d'avoir joué la question ; se taire ne la mérite pas.
    //
    // La saignée reste plafonnée par ce qu'il y a à prendre : le score
    // descend jusqu'à zéro et s'y arrête, il ne devient jamais négatif.
    if (!answer) {
      run = 0;
      const brut = questionPoints({
        correct: false,
        confidence: null,
        combo: 0,
        speedBonus: false,
        answeredAtMs: null,
        // L'arbitre datait l'engagement d'une question muette à la fin de la
        // grâce — celui des parties le fait toujours (arbitrerPartie,
        // lib/multi/jeu.ts). On compte pareil, sans quoi le
        // score d'une partie dépendrait de qui l'a calculé.
        stakedAtMs: limitMs + DUEL_STAKE_GRACE_SECONDS * 1000,
        limitMs,
      });
      const saignee = Math.min(brut.saignee, summary.points);
      summary.points -= saignee;
      // `base` à zéro comme `points` : le détail du projecteur montre les
      // termes d'une addition, et une base de cinq qui ne serait pas comptée
      // ferait mentir la ligne.
      summary.perQuestion.set(qid, { ...brut, base: 0, points: 0, saignee, cumul: summary.points });
      continue;
    }

    summary.answered++;
    times.push(tempsDeReponse(answer));
    run = answer.correct ? run + 1 : 0;
    if (answer.correct) {
      summary.correct++;
      summary.bestCombo = Math.max(summary.bestCombo, run);
    }

    const brut = questionPoints({
      correct: answer.correct,
      confidence: answer.confidence,
      combo: run,
      speedBonus: answer.correct && gagneLaVitesse(qid),
      // Le temps du tour, pas celui de la proposition : c'est lui qu'on
      // affiche et qu'on fait courir au projecteur.
      answeredAtMs: tempsDeReponse(answer),
      stakedAtMs: answer.stakedAtMs,
      limitMs,
    });
    // La saignée ne prend que ce qui existe : on ne descend pas sous zéro.
    const saignee = Math.min(brut.saignee, summary.points);
    summary.points = summary.points - saignee + brut.points;
    summary.perQuestion.set(qid, { ...brut, saignee, cumul: summary.points });
  }

  if (times.length) summary.averageMs = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
  return summary;
}

/**
 * Le score d'un duel, relu pour l'historique — le duel est retiré depuis le
 * 4 octobre 2026, mais ses parties se comptent encore dans les Statistiques
 * et le bilan.
 */
export function scoreDuel(
  questionIds: string[],
  hostUsername: string,
  guestUsername: string | null,
  answers: ScorableAnswer[],
  limitMsFor: (questionId: string) => number,
): { host: DuelPlayerSummary; guest: DuelPlayerSummary } {
  const trouver = (username: string, qid: string) =>
    answers.find((a) => a.username === username && a.questionId === qid);

  /**
   * Le point de vitesse ne récompense plus de courir : il départage.
   *
   * Il ne tombe que si les deux ont juste — sinon on était payé pour se
   * précipiter contre quelqu'un qui se trompait, ce qui punissait de
   * réfléchir. À égalité de temps, personne ne l'a.
   */
  const vainqueurVitesse = new Map<string, string>();
  for (const qid of questionIds) {
    const h = trouver(hostUsername, qid);
    const g = guestUsername ? trouver(guestUsername, qid) : undefined;
    if (!h?.correct || !g?.correct || tempsDeReponse(h) === tempsDeReponse(g)) continue;
    vainqueurVitesse.set(qid, tempsDeReponse(h) < tempsDeReponse(g) ? hostUsername : guestUsername!);
  }

  const host = scorePlayer(
    questionIds,
    answers.filter((a) => a.username === hostUsername),
    limitMsFor,
    (qid) => vainqueurVitesse.get(qid) === hostUsername,
  );
  const guest = guestUsername
    ? scorePlayer(
        questionIds,
        answers.filter((a) => a.username === guestUsername),
        limitMsFor,
        (qid) => vainqueurVitesse.get(qid) === guestUsername,
      )
    : emptySummary();

  for (const qid of questionIds) {
    const h = trouver(hostUsername, qid);
    const g = guestUsername ? trouver(guestUsername, qid) : undefined;
    if (h && (!g || tempsDeReponse(h) < tempsDeReponse(g))) host.fastest++;
    else if (g && (!h || tempsDeReponse(g) < tempsDeReponse(h))) guest.fastest++;
  }
  return { host, guest };
}

/** Same shape as DuelPlayerSummary minus perQuestion, which is a Map and doesn't survive the JSON the client polls. */
export type DuelSummaryPayload = Omit<DuelPlayerSummary, "perQuestion">;
