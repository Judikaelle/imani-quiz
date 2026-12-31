import { and, eq } from "drizzle-orm";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { emoteVive } from "@/lib/figure/emotes";
import { type PlayableQuestion, withoutSolution } from "@/lib/duel/etat";
import { langueDeLaPartie, type Langue } from "@/lib/i18n/langues";
import { ligneDuLecteur, questionsDuLecteur } from "@/lib/multi/langue-du-lecteur";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds, tempsDeReponse } from "@/lib/duel/scoring";
import { detailDe } from "@/lib/multi/course-au-classement";
import { arbitrerPartie } from "@/lib/multi/jeu";
import { meneurDe, type ModeDePartie, vainqueurDeVitesse } from "@/lib/multi/regles";
import type { QuestionAuProjecteur } from "@/lib/multi/reveal";
import { estElimine } from "@/lib/multi/royale";
import { chefDeTable, peutVoirLaSalle } from "@/lib/multi/ecran-tele";
import { joueursDe } from "@/lib/multi/salle";
import { classer, type LigneDeClassement, scorePartie } from "@/lib/multi/scoring";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * Ce que la salle sonde chaque seconde.
 *
 * Même discrétion qu'en duel pendant la partie : personne ne sait si une
 * réponse est juste, ni le score de quiconque. Tout se découvre au classement.
 */

export interface JoueurVu {
  username: string;
  avatar: string | null;
  abandonne: boolean;
  /** A choisi une proposition pour la question en cours. */
  aRepondu: boolean;
  /** S'est engagé — sa question est finie. */
  aMise: boolean;
  /**
   * L'emote qu'il joue en ce moment — l'emoji, tel quel. Vide s'il n'en joue
   * aucune. Diffusée comme qui a répondu : un champ d'état, poli chaque
   * seconde. Ne dure que le temps d'une boucle — l'écran le montre, puis
   * l'ignore.
   */
  emote: string | null;
  /** Les vies qu'il lui reste. Trois hors royale, où la colonne ne sert à rien. */
  vies: number;
  /**
   * Plus de vie, mais toujours là — voir estElimine.
   *
   * Toujours faux hors royale : la colonne existe partout et personne n'y
   * touche ailleurs, donc la lire sans le mode dirait « éliminé » de quelqu'un
   * qui joue une partie sans vies.
   */
  elimine: boolean;
}

/** Une question du récapitulatif : sa solution, et ce qu'en a fait chacun — de quoi la jouer au projecteur. */
export interface LigneDeRecap extends QuestionAuProjecteur {
  question: SessionQuestion;
  /** Le temps imparti à cette question : la course se trace contre lui. */
  limitMs: number;
}

export interface EtatDePartie {
  code: string;
  hostUsername: string;
  /** L'écran de l'hôte est une télé : chacun joue sur son téléphone (lib/multi/ecran-tele.ts). */
  ecranTele: boolean;
  /** Devant une télé, le téléphone qui tient la télécommande (chefDeTable). Nul ailleurs. */
  chefDeTable: string | null;
  /** La partie que la télé a relancée depuis celle-ci : les téléphones y passent. */
  partieSuivante: string | null;
  status: "waiting" | "playing" | "finished" | "abandoned";
  mode: "qcm" | "libre";
  /**
   * Le mode de JEU — classique ou royale — à ne pas confondre avec `mode`
   * ci-dessus, qui est le type de QUESTION. Sans ce champ, aucun écran ne
   * peut se comporter différemment en royale : il n'a nulle part où lire le
   * mode de la partie qu'il affiche.
   */
  modeDeJeu: ModeDePartie;
  theme: string | null;
  joueurs: JoueurVu[];
  currentIndex: number;
  totalQuestions: number;
  question: PlayableQuestion | null;
  /** Une durée, pas une date — voir DuelState.questionElapsedMs. */
  questionElapsedMs: number | null;
  timerSeconds: number;
  myAnswered: boolean;
  myStaked: boolean;
  /** Mes vies. Sans objet hors royale, où rien n'en retire. */
  mesVies: number;
  /**
   * À zéro vie, et toujours à table.
   *
   * À ne surtout pas confondre avec `abandonne`, qui coupe le sondage et
   * affiche « Tu as quitté cette partie. » : l'éliminé reste, et regarder est
   * la moitié du mode.
   */
  jeSuisElimine: boolean;
  /** Tous les autres encore là se sont engagés : ma certitude fera tourner la question. */
  autresEngages: boolean;
  /** La question que montre le projecteur ; égale au total, il est fini. */
  revealIndex: number;
  /**
   * Depuis quand elle est montrée, vu du serveur — une durée, négative avant le
   * départ.
   *
   * CETTE PHASE NÉGATIVE S'EST ALLONGÉE EN ROYALE, et il valait mieux le dire
   * que de le laisser découvrir : le projecteur d'une royale est daté en
   * réservant le passage, la trappe et la dernière grille — vingt et une
   * secondes — en plus de DEPART_DU_REVEAL_MS. Ce n'est pas une
   * dérive : c'est le temps que le mode passe à montrer sa dernière
   * élimination, et l'écran de royale le remplira. Les écrans du Multijoueur,
   * qui servent la royale en attendant le sien, y lisent simplement « pas
   * encore commencé » — useHorlogePartagee rend la lecture du serveur telle
   * quelle, et les sons du projecteur ne partent qu'à partir de zéro.
   */
  revealElapsedMs: number | null;
  /** Qui fait avancer le projecteur. */
  meneur: string | null;
  /** Null pendant la partie, et tant qu'on ne les demande pas : voir `avecResultats`. */
  classement: LigneDeClassement[] | null;
  recap: LigneDeRecap[] | null;
}

/**
 * `avecResultats` ajoute le classement et le récapitulatif : les questions
 * avec leur solution et le barème rejoué. Comme en duel, la salle le demande
 * une fois la partie finie et le garde — le sondage, lui, continue pendant le
 * projecteur, et n'a pas à rejouer le barème de huit joueurs chaque seconde.
 */
/**
 * Le récapitulatif d'une partie finie et son classement — ce que le
 * projecteur rejoue, question par question.
 *
 * Pur, à partir de ce que la base a gardé : l'écran de fin le demande, et
 * l'album le refait pour chaque partie jouée (lib/album/lire.ts). Les
 * autocollants s'en déduisent sans hasard (lib/multi/reveal.ts) : ceux de
 * l'album sont ceux que le projecteur a montrés.
 */
export function recapDePartie(
  p: Parameters<typeof questionTimerSeconds>[1] & { questionIds: string[] },
  usernames: string[],
  reponses: (typeof partieReponse.$inferSelect)[],
  byId: Map<string, SessionQuestion>,
): { classement: LigneDeClassement[]; recap: LigneDeRecap[] } {
  const limitFor = (qid: string) => questionTimerSeconds(byId.get(qid) ?? null, p) * 1000;
  const scores = scorePartie(p.questionIds, usernames, reponses, limitFor);
  const recap = p.questionIds.flatMap((qid) => {
    const q = byId.get(qid);
    if (!q) return [];
    const ligne: LigneDeRecap = {
      question: q,
      questionId: q.id,
      answer: q.answer,
      choices: q.choices,
      limitMs: limitFor(qid),
      reponses: {},
      points: {},
      cumul: {},
      detail: {},
      // La même fonction que le barème : le sticker « Éclair » ne peut pas
      // désigner quelqu'un d'autre que celui qui a eu le point.
      vitesse: vainqueurDeVitesse(reponses.filter((x) => x.questionId === qid)),
    };
    for (const u of usernames) {
      const r = reponses.find((x) => x.username === u && x.questionId === qid);
      if (r) ligne.reponses[u] = { correct: r.correct, choice: r.choice, ms: tempsDeReponse(r), confidence: r.confidence };
      const d = scores.get(u)?.perQuestion.get(qid);
      ligne.points[u] = d ? d.points - d.saignee : 0;
      ligne.cumul[u] = d?.cumul ?? 0;
      if (d) ligne.detail![u] = detailDe(d);
    }
    return [ligne];
  });
  return { classement: classer(scores), recap };
}

export async function lireEtatDePartie(
  partieId: string,
  lecteur: string,
  /** `langue` : celle où ce lecteur lit les questions ; celle de la partie sans elle (lib/multi/langue-du-lecteur.ts). */
  options: { avecResultats?: boolean; langue?: Langue } = {},
  /** Ce que l'appelant vient de lire, et que personne n'a réécrit depuis. */
  deja?: { partie: typeof partie.$inferSelect; joueurs: (typeof partieJoueur.$inferSelect)[] },
): Promise<EtatDePartie | null> {
  const db = getDuelDb();
  const p = deja?.partie ?? (await db.select().from(partie).where(eq(partie.id, partieId)).get());
  if (!p) return null;
  const joueurs = deja?.joueurs ?? (await joueursDe(db, partieId));
  // Toutes les réponses de la partie ne servent qu'au barème : pendant le jeu,
  // celles de la question en cours suffisent, et pendant le projecteur aucune
  // — c'est le sondage de huit joueurs, chaque seconde.
  const reponses =
    p.status === "finished" && options.avecResultats
      ? await db.select().from(partieReponse).where(eq(partieReponse.partieId, partieId)).all()
      : p.status === "playing"
        ? await db
            .select()
            .from(partieReponse)
            .where(and(eq(partieReponse.partieId, partieId), eq(partieReponse.questionId, p.questionIds[p.currentIndex])))
            .all()
        : [];

  const questionId = p.questionIds[p.currentIndex];
  const question: SessionQuestion | null =
    p.status === "playing" ? ((await getQuestionsByIds([questionId], langueDeLaPartie(p))).get(questionId) ?? null) : null;
  const limitMs = questionTimerSeconds(question, p) * 1000;
  const lue = question ? (await questionsDuLecteur(p, new Map([[questionId, question]]), options.langue)).get(questionId)! : null;
  const duTour = p.status === "playing" ? reponses.filter((r) => r.questionId === questionId) : [];

  const royale = p.modeDeJeu === "royale";
  const vus: JoueurVu[] = joueurs.map((j) => {
    const r = duTour.find((x) => x.username === j.username);
    return {
      username: j.username,
      avatar: j.avatar,
      abandonne: j.abandonne,
      aRepondu: !!r,
      aMise: r?.confidence != null,
      emote: emoteVive(j),
      vies: j.vies,
      elimine: royale && estElimine(j),
    };
  });
  const moi = vus.find((j) => j.username === lecteur);

  let classement: LigneDeClassement[] | null = null;
  let recap: LigneDeRecap[] | null = null;
  if (p.status === "finished" && options.avecResultats) {
    const byId = await getQuestionsByIds(p.questionIds, langueDeLaPartie(p));
    ({ classement, recap } = recapDePartie(
      p,
      joueurs.map((j) => j.username),
      reponses,
      byId,
    ));
    // Le barème sur la langue de la partie, le texte dans celle du lecteur.
    const lues = await questionsDuLecteur(p, byId, options.langue);
    recap = recap.map((l) => ligneDuLecteur(l, lues.get(l.questionId)));
  }

  return {
    code: p.code,
    hostUsername: p.hostUsername,
    ecranTele: !!p.ecranTele,
    chefDeTable: chefDeTable(p, joueurs),
    partieSuivante: p.partieSuivante ?? null,
    status: p.status,
    mode: p.mode,
    modeDeJeu: (p.modeDeJeu ?? "classique") as ModeDePartie,
    theme: p.theme,
    joueurs: vus,
    currentIndex: p.currentIndex,
    totalQuestions: p.questionIds.length,
    question: lue ? withoutSolution(lue, p.id) : null,
    questionElapsedMs: p.questionStartedAt ? Date.now() - p.questionStartedAt.getTime() : null,
    timerSeconds: Math.round(limitMs / 1000),
    myAnswered: moi?.aRepondu ?? false,
    myStaked: moi?.aMise ?? false,
    mesVies: moi?.vies ?? 0,
    jeSuisElimine: moi?.elimine ?? false,
    autresEngages: vus.filter((j) => j.username !== lecteur && !j.abandonne).every((j) => j.aMise),
    revealIndex: p.revealIndex,
    revealElapsedMs: p.revealStartedAt ? Date.now() - p.revealStartedAt.getTime() : null,
    meneur: meneurDe(p.hostUsername, joueurs, p.ecranTele),
    classement,
    recap,
  };
}

export type LectureDePartie = { quoi: "introuvable" } | { quoi: "interdit" } | { quoi: "etat"; etat: EtatDePartie };

/**
 * Arbitre puis lit — pour qui fait partie de la salle, et on le vérifie
 * d'abord, comme etatPourLecteur le fait pour le duel.
 */
export async function etatDePartiePourLecteur(
  partieId: string,
  username: string,
  options: { avecResultats?: boolean; langue?: Langue } = {},
): Promise<LectureDePartie> {
  const db = getDuelDb();
  // UNE lecture de la partie et de ses joueurs, passée à l'arbitre puis à la
  // lecture de l'état : chacun relisait les siennes, et le relevé de qui ne
  // fait que regarder coûtait sept allers-retours en série, dont quatre
  // relisaient ce qu'on venait de lire. Trois suffisent. Si l'arbitre a pu
  // écrire, la lecture repart de la base — c'est le seul cas où ce qu'on
  // tient a pu vieillir.
  const p = await db.select().from(partie).where(eq(partie.id, partieId)).get();
  if (!p) return { quoi: "introuvable" };
  const joueurs = await joueursDe(db, partieId);
  if (!peutVoirLaSalle(p, joueurs, username)) return { quoi: "interdit" };
  const deja = { partie: p, joueurs };
  const aEcrit = await arbitrerPartie(partieId, username, deja);
  const etat = await lireEtatDePartie(partieId, username, options, aEcrit ? undefined : deja);
  return etat ? { quoi: "etat", etat } : { quoi: "introuvable" };
}
