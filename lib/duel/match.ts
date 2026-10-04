import { and, desc, eq, inArray, or } from "drizzle-orm";
import { getDb, getDuelDb, type DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelMatch, duelSession } from "@/lib/db/schema";
import { isDemoUsername } from "@/lib/auth/demo";
import { BOT_AVATAR } from "@/lib/duel/avatars";
import { BORNES, borner, formatDeMatch } from "@/lib/duel/bornes";
import { DUEL_BOT_USERNAME } from "@/lib/duel/bot";
import { type MancheNotee, manchesEnCache, mettreEnCacheManche } from "@/lib/duel/cache-manches";
import { codeUnique } from "@/lib/duel/code";
import { clauseDuDernierEnAttente, codeNormalise, deciderEntree } from "@/lib/duel/entree";
import { playerName } from "@/lib/duel/display";
import { pickDemoQuestionIds } from "@/lib/duel/demo-questions";
import { ALL_THEMES, deciderIssueDuMatch, type MatchThemeMode, RANDOM_THEME, roundsToWin } from "@/lib/duel/match-format";
import { getQuestionsByIds, pickDuelQuestions } from "@/lib/duel/question-pool";
import { collectQuestionIdsWithTypes, type SessionQuestion } from "@/lib/quiz/queries";
import { DUEL_TIMER_SECONDS, uniqueCode } from "@/lib/duel/queries";
import { questionTimerSeconds, scoreDuel } from "@/lib/duel/scoring";
import { shuffled } from "@/lib/quiz/queries";

// A Best of X match is not a game engine of its own — it's a sequence of
// ordinary duel_session rounds (see the matchId/matchRound columns), linked
// by a duel_match row that only holds what sits above a single round: the
// format, one theme per round, and who's playing. Every round is played
// through the exact same createDuel/setDuelReady/getDuelState/etc. pipeline
// a "partie rapide" uses — this file only decides when to create the next
// round and when the match itself is over.

/** Même fabrique que le code d'un duel (lib/duel/code.ts), sur la colonne de duel_match. */
async function uniqueMatchCode(db: DrizzleDb): Promise<string> {
  return codeUnique(
    async (code) => !!(await db.select({ id: duelMatch.id }).from(duelMatch).where(eq(duelMatch.code, code)).get()),
    "match",
  );
}

type MatchRow = typeof duelMatch.$inferSelect;

/**
 * Creates one round's duel_session — used both for round 1 (createDuelMatch)
 * and for every following round (getDuelMatchState's referee). guestReady is
 * set up front when the opponent is the bot, exactly like createDuel's
 * againstBot branch, since the bot never clicks "ready" itself.
 */
async function createRoundSession(db: DrizzleDb, match: MatchRow, round: number, theme: string | null) {
  const isDemo = isDemoUsername(match.hostUsername);
  // Les questions des manches déjà jouées de CE match : la fenêtre des cinq
  // dernières parties ne les couvre plus dès la sixième manche d'un BO7.
  const dejaPosees = (
    await db.select({ questionIds: duelSession.questionIds }).from(duelSession).where(eq(duelSession.matchId, match.id)).all()
  ).flatMap((r) => r.questionIds);
  // Demo accounts never touch quiz_question/document — see lib/duel/demo-questions.ts.
  const questionIds = isDemo
    ? pickDemoQuestionIds(match.roundQuestions)
    : await pickDuelQuestions(match.roundQuestions, match.mode, theme, dejaPosees);
  if (questionIds.length === 0) throw new Error(`Aucune question disponible pour le thème de la manche ${round}.`);
  const code = await uniqueCode(db);
  return db
    .insert(duelSession)
    .values({
      code,
      hostUsername: match.hostUsername,
      guestUsername: match.guestUsername,
      guestReady: match.guestUsername === DUEL_BOT_USERNAME,
      // Le bot ne passe jamais par le salon : sa figure est posée ici, sinon
      // chaque manche l'afficherait avec le masque de repli.
      guestAvatar: match.guestUsername === DUEL_BOT_USERNAME ? BOT_AVATAR : null,
      questionIds,
      mode: match.mode,
      timerSeconds: match.timerSeconds,
      theme: isDemo ? null : theme,
      matchId: match.id,
      matchRound: round,
    })
    // Two concurrent polls can both decide "round N+1 is missing, create it"
    // — the unique index on (matchId, matchRound) makes this a no-op for
    // whichever commits second, same idiom as setDuelReady's status guard.
    .onConflictDoNothing({ target: [duelSession.matchId, duelSession.matchRound] })
    .returning()
    .get();
}

/**
 * Les thèmes parmi lesquels un tirage « aléatoire » pioche : culture générale
 * seulement, et seulement ceux qui portent au moins une question dans le mode
 * du match.
 *
 * Ce second filtre n'est pas une précaution de confort. Le tirage se faisait
 * sur listQuizThemes(), qui compte les questions tous modes confondus : un
 * thème riche en texte libre mais vide en QCM pouvait sortir, et
 * createRoundSession n'avait alors plus rien à tirer. Pour la manche 1 c'est
 * une erreur à la création, que le formulaire sait montrer ; pour les
 * suivantes, la manche est créée par l'arbitre à l'intérieur de
 * getDuelMatchState, donc l'exception serait remontée dans la route que la
 * salle interroge chaque seconde — le match aurait gelé sans rien dire.
 */
async function randomThemeSlugs(mode: "qcm" | "libre"): Promise<string[]> {
  const questions = await collectQuestionIdsWithTypes(getDb());
  const slugs = new Set<string>();
  for (const question of questions) {
    if (question.mode !== mode) continue;
    for (const type of question.types) if (type.startsWith("cg-")) slugs.add(type);
  }
  return [...slugs];
}

/**
 * One random theme per round. Recycles the shuffled pool if there are more
 * rounds than available themes rather than repeating the same one
 * back-to-back where avoidable.
 */
function spreadRandomly(slugs: string[], maxRounds: number): (string | null)[] {
  if (slugs.length === 0) return Array.from({ length: maxRounds }, () => null);
  const themes: string[] = [];
  while (themes.length < maxRounds) themes.push(...shuffled(slugs));
  return themes.slice(0, maxRounds);
}

/**
 * Turns the creator's intent into one concrete theme per round, once, at
 * creation time.
 *
 * Everything downstream reads match.themes and never learns which mode
 * produced it — and because scoreMatchRounds withholds the theme of any
 * round that hasn't started, a hand-picked programme stays as hidden from
 * the opponent as a drawn one.
 */
/**
 * Exportée pour lib/multi/match.ts : ce calcul ne dépend ni du nombre de
 * joueurs ni du moteur de manche, c'est le même tirage pour un duel ou pour
 * une partie à huit. Réutilisée plutôt que recopiée.
 */
export async function resolveThemes(
  maxRounds: number,
  themeMode: MatchThemeMode,
  chosen: string[] | undefined,
  mode: "qcm" | "libre",
): Promise<(string | null)[]> {
  const slugs = await randomThemeSlugs(mode);
  const drawOne = () => (slugs.length ? slugs[Math.floor(Math.random() * slugs.length)] : null);

  if (themeMode === "manual") {
    // Une manche laissée sur « Aléatoire » est tirée pour elle seule : un
    // programme peut donc mêler manches décidées et manches mystère. Et une
    // manche sur « Toutes les matières » n'a pas de thème du tout — elle
    // pioche dans tout ce qui existe.
    return Array.from({ length: maxRounds }, (_, i) => {
      const pick = chosen?.[i];
      if (pick === ALL_THEMES) return null;
      return !pick || pick === RANDOM_THEME ? drawOne() : pick;
    });
  }
  return spreadRandomly(slugs, maxRounds);
}

export interface CreateDuelMatchOptions {
  /** Odd — see MATCH_ROUND_COUNTS in lib/duel/match-format.ts. */
  maxRounds: number;
  /** Questions per round — see MATCH_ROUND_QUESTION_COUNTS. */
  roundQuestions: number;
  mode?: "qcm" | "libre";
  timerSeconds?: number;
  /** Match d'entraînement : l'adversaire est le bot sur toutes les manches. */
  againstBot?: boolean;
  /** Comment les thèmes sont décidés — défaut : un tirage différent par manche. */
  themeMode?: MatchThemeMode;
  /** Mode manuel seulement : un slug par manche, ou RANDOM_THEME pour laisser le hasard décider de celle-là. */
  themes?: string[];
}

export async function createDuelMatch(hostUsername: string, options: CreateDuelMatchOptions) {
  const isDemo = isDemoUsername(hostUsername);
  const { againstBot = false, themeMode = "random-per-round" } = options;
  // Bornés ici, et non seulement par les crans de l'écran — voir lib/duel/bornes.ts.
  const maxRounds = formatDeMatch(options.maxRounds);
  const roundQuestions = borner(options.roundQuestions, BORNES.questionsParManche);
  const timerSeconds = borner(options.timerSeconds ?? DUEL_TIMER_SECONDS, BORNES.chrono);
  const mode = isDemo ? "qcm" : (options.mode ?? "qcm");
  // Les comptes de démo jouent sur le pool local, qui n'a pas de thèmes.
  const themes = isDemo
    ? Array.from({ length: maxRounds }, () => null)
    : await resolveThemes(maxRounds, themeMode, options.themes, mode);
  const db = getDuelDb();
  const code = await uniqueMatchCode(db);
  const guestUsername = againstBot ? DUEL_BOT_USERNAME : null;

  const match = await db
    .insert(duelMatch)
    .values({
      code,
      hostUsername,
      guestUsername,
      maxRounds,
      roundQuestions,
      themes,
      mode,
      timerSeconds,
    })
    .returning()
    .get();

  await createRoundSession(db, match, 1, themes[0] ?? null);

  return { id: match.id, code: match.code };
}

export type JoinDuelMatchResult = { id: string } | { error: "not_found" | "full" };

export async function joinDuelMatch(code: string, guestUsername: string): Promise<JoinDuelMatchResult> {
  const db = getDuelDb();
  const match = await db.select().from(duelMatch).where(eq(duelMatch.code, codeNormalise(code))).get();

  // La même règle que côté duel, écrite une fois — voir lib/duel/entree.ts.
  const entree = deciderEntree(match, guestUsername);
  if (entree.quoi === "introuvable") return { error: "not_found" };
  if (entree.quoi === "complet") return { error: "full" };
  if (entree.quoi === "prendre-la-place") await attachGuest(db, match!.id, guestUsername);
  return { id: match!.id };
}

/** La manche 1 a été créée sans adversaire — on la complète maintenant qu'il y en a un. */
async function attachGuest(db: DrizzleDb, matchId: string, guestUsername: string): Promise<void> {
  // D'un seul tenant : en deux écritures, deux arrivées entrelacées pouvaient
  // laisser au match un invité et à sa manche 1 un autre, sans issue.
  await db.batch([
    db.update(duelMatch).set({ guestUsername }).where(eq(duelMatch.id, matchId)),
    db
      .update(duelSession)
      .set({ guestUsername })
      .where(and(eq(duelSession.matchId, matchId), eq(duelSession.matchRound, 1))),
  ]);
}

/**
 * Rejoint les Playoffs en attente les plus récents, sans code.
 *
 * Même raccourci que joinLatestDuel côté duel, et mêmes garde-fous : on ne
 * rejoint pas ses propres Playoffs, et les comptes de démo ne voient que ceux
 * des autres comptes de démo — leurs questions ne sortent pas du même pool.
 * Pratique tant qu'on est deux à jouer, à retirer si l'app s'ouvre.
 */
export async function joinLatestDuelMatch(guestUsername: string): Promise<JoinDuelMatchResult> {
  const db = getDuelDb();
  const match = await db
    .select()
    .from(duelMatch)
    .where(clauseDuDernierEnAttente(duelMatch, guestUsername))
    .orderBy(desc(duelMatch.createdAt))
    .get();
  if (!match) return { error: "not_found" };
  if (!match.guestUsername) await attachGuest(db, match.id, guestUsername);
  return { id: match.id };
}

export interface DuelMatchRoundInfo {
  round: number;
  theme: string | null;
  sessionId: string | null;
  status: "waiting" | "playing" | "finished" | "abandoned" | null;
  hostPoints: number | null;
  guestPoints: number | null;
  winner: "host" | "guest" | "draw" | null;
  /**
   * De quoi raconter la manche, et pas seulement l'annoncer.
   *
   * Le résumé n'avait que les points : ses cartes se réduisaient à deux
   * nombres et paraissaient vides. scoreDuel calcule déjà tout ceci pour
   * chaque manche — le porter jusqu'ici ne coûte rien de plus.
   */
  hostCorrect: number | null;
  guestCorrect: number | null;
  hostBestCombo: number | null;
  guestBestCombo: number | null;
  questionCount: number | null;
}

/**
 * Note une manche terminée — et la retient, puisqu'elle ne changera plus.
 *
 * Séparée de la boucle pour que le cache ait un seul point d'entrée : une
 * manche est notée ici ou nulle part, et mise en cache dans le même geste.
 */
function noterLaManche(
  session: typeof duelSession.$inferSelect,
  byId: Map<string, SessionQuestion>,
  answers: (typeof duelAnswer.$inferSelect)[],
): MancheNotee {
  const limitFor = (qid: string) => questionTimerSeconds(byId.get(qid) ?? null, session) * 1000;
  const scored = scoreDuel(
    session.questionIds,
    session.hostUsername,
    session.guestUsername,
    answers.filter((a) => a.duelSessionId === session.id),
    limitFor,
  );
  const note: MancheNotee = {
    hostPoints: scored.host.points,
    guestPoints: scored.guest.points,
    hostCorrect: scored.host.correct,
    guestCorrect: scored.guest.correct,
    hostBestCombo: scored.host.bestCombo,
    guestBestCombo: scored.guest.bestCombo,
    winner:
      scored.host.points > scored.guest.points ? "host" : scored.host.points < scored.guest.points ? "guest" : "draw",
  };
  mettreEnCacheManche(session.id, note);
  return note;
}

/**
 * Pure — no writes, no round creation. Walks every round slot the format
 * allows, scoring the ones that have a finished duel_session and leaving the
 * rest empty. Shared between the live match state (which adds the referee
 * logic on top) and the history list (which only ever reads finished/
 * abandoned matches and has no reason to run that logic at all).
 */
async function scoreMatchRounds(
  db: DrizzleDb,
  match: MatchRow,
  sessions: (typeof duelSession.$inferSelect)[],
): Promise<{ rounds: DuelMatchRoundInfo[]; hostWins: number; guestWins: number; playedRounds: number }> {
  const maxRounds = match.maxRounds;
  const finished = sessions.filter((s) => s.status === "finished");
  // Une manche terminée ne change plus : sa note est gardée, et seules celles
  // qu'on n'a jamais notées coûtent une lecture. Voir lib/duel/cache-manches.ts.
  const dejaNotees = manchesEnCache(finished.map((s) => s.id));
  const aNoter = finished.filter((s) => !dejaNotees.has(s.id));
  const byId = await getQuestionsByIds([...new Set(aNoter.flatMap((s) => s.questionIds))]);
  const allAnswers = aNoter.length
    ? await db
        .select()
        .from(duelAnswer)
        .where(
          inArray(
            duelAnswer.duelSessionId,
            aNoter.map((s) => s.id),
          ),
        )
        .all()
    : [];

  const rounds: DuelMatchRoundInfo[] = [];
  let hostWins = 0;
  let guestWins = 0;
  let playedRounds = 0;

  for (let round = 1; round <= maxRounds; round++) {
    const session = sessions.find((s) => s.matchRound === round);
    if (!session) {
      // theme is deliberately withheld here, not read from match.themes —
      // that array holds every round's pre-assignment from the moment the
      // match is created, and a round that hasn't started yet must not leak
      // its theme through this API response before a player can even see
      // it in the UI. See getDuelMatchState's referee below, which is the
      // only place a round's real theme enters the response, and only once
      // that round has actually been created.
      rounds.push({
        round,
        theme: null,
        sessionId: null,
        status: null,
        hostPoints: null,
        guestPoints: null,
        winner: null,
        hostCorrect: null,
        guestCorrect: null,
        hostBestCombo: null,
        guestBestCombo: null,
        questionCount: null,
      });
      continue;
    }

    let hostPoints: number | null = null;
    let guestPoints: number | null = null;
    let hostCorrect: number | null = null;
    let guestCorrect: number | null = null;
    let hostBestCombo: number | null = null;
    let guestBestCombo: number | null = null;
    let winner: DuelMatchRoundInfo["winner"] = null;

    if (session.status === "finished") {
      playedRounds++;
      const note = dejaNotees.get(session.id) ?? noterLaManche(session, byId, allAnswers);
      hostPoints = note.hostPoints;
      guestPoints = note.guestPoints;
      hostCorrect = note.hostCorrect;
      guestCorrect = note.guestCorrect;
      hostBestCombo = note.hostBestCombo;
      guestBestCombo = note.guestBestCombo;
      winner = note.winner;
      if (winner === "host") hostWins++;
      else if (winner === "guest") guestWins++;
    } else if (session.status === "abandoned") {
      // Counts toward the round budget so a match can't hang forever, but
      // credits no one — same as a drawn round.
      playedRounds++;
    }

    rounds.push({
      round,
      theme: session.theme,
      sessionId: session.id,
      status: session.status,
      hostPoints,
      guestPoints,
      winner,
      hostCorrect,
      guestCorrect,
      hostBestCombo,
      guestBestCombo,
      questionCount: session.questionIds.length,
    });
  }

  return { rounds, hostWins, guestWins, playedRounds };
}

/** Qui a le droit de faire avancer ce match. Absent : l'appelant ne se nomme pas, donc on ne lui refuse rien. */
function estDuMatch(match: MatchRow, arbitre: string | undefined): boolean {
  return arbitre === undefined || match.hostUsername === arbitre || match.guestUsername === arbitre;
}

export interface DuelMatchState {
  id: string;
  code: string;
  hostUsername: string;
  guestUsername: string | null;
  status: "waiting" | "playing" | "finished" | "abandoned";
  mode: "qcm" | "libre";
  timerSeconds: number;
  roundsToWin: number;
  maxRounds: number;
  hostWins: number;
  guestWins: number;
  matchWinner: "host" | "guest" | "draw" | null;
  /** Les figures choisies au salon de la première manche — elles valent pour tout le match. */
  hostAvatar: string | null;
  guestAvatar: string | null;
  rounds: DuelMatchRoundInfo[];
  /** 1-based round to display: the one being played, or — once the match is over — the last one that exists. */
  activeRound: number;
}

/**
 * Fait avancer le match : crée la manche suivante quand la précédente est
 * jouée, et arrête le match quand il est décidé. C'est la seule fonction qui
 * écrit pour faire progresser des Playoffs.
 *
 * Elle vivait à l'intérieur de `getDuelMatchState`, si bien que LIRE l'état
 * faisait avancer le match. Le duel avait défait exactement ce nœud — voir
 * `refereeDuel` et `readDuelState` dans queries.ts — et la leçon n'avait pas
 * traversé : l'arbitrage se trouvait multiplié par le nombre de lecteurs, et
 * l'on ne pouvait pas observer un match sans le pousser.
 *
 * Elle ne change rien au comportement d'aujourd'hui : la route appelle l'une
 * puis l'autre. Elle rend en revanche la lecture raisonnable — et un jour
 * possible depuis un écran qui regarde sans jouer.
 */
export async function refereeDuelMatch(matchId: string, arbitre?: string): Promise<void> {
  const db = getDuelDb();
  const match = await db.select().from(duelMatch).where(eq(duelMatch.id, matchId)).get();
  if (!match) return;
  if (match.status === "abandoned") return;
  if (!estDuMatch(match, arbitre)) return;

  const sessions = await db.select().from(duelSession).where(eq(duelSession.matchId, matchId)).all();
  const { rounds, hostWins, guestWins, playedRounds } = await scoreMatchRounds(db, match, sessions);

  // La décision vit dans match-format.ts, avec ses tests : c'est elle qui
  // avait déclaré nul un BO3 gagné une manche à zéro.
  const issue = deciderIssueDuMatch(hostWins, guestWins, playedRounds, match.maxRounds);
  let status = match.status;

  if (issue) {
    status = "finished";
  } else if (match.guestUsername) {
    const nextRound = playedRounds + 1;
    const nextInfo = rounds[nextRound - 1];
    if (nextInfo && !nextInfo.sessionId) {
      await createRoundSession(db, match, nextRound, match.themes[nextRound - 1] ?? null);
    }
    status = "playing";
  }

  if (status !== match.status) {
    await db
      .update(duelMatch)
      .set({ status })
      .where(and(eq(duelMatch.id, matchId), eq(duelMatch.status, match.status)))
      .run();
  }
}

/**
 * Lit l'état d'un match pour la salle. N'écrit rien, jamais.
 *
 * Le statut rendu est celui que l'arbitre vient de poser : on relit la ligne,
 * plutôt que de redécider ici — deux endroits qui décident de la même chose
 * finissent par ne plus dire la même.
 */
export async function readDuelMatchState(matchId: string): Promise<DuelMatchState | null> {
  const db = getDuelDb();
  const match = await db.select().from(duelMatch).where(eq(duelMatch.id, matchId)).get();
  if (!match) return null;

  const sessions = await db.select().from(duelSession).where(eq(duelSession.matchId, matchId)).all();
  const { rounds, hostWins, guestWins, playedRounds } = await scoreMatchRounds(db, match, sessions);

  // L'issue se relit ici aussi, mais sans rien écrire : elle nomme le
  // vainqueur que la salle affiche, là où l'arbitre s'en sert pour arrêter le
  // match. Même fonction, mêmes tests, deux usages.
  const matchWinner =
    match.status === "abandoned" ? null : deciderIssueDuMatch(hostWins, guestWins, playedRounds, match.maxRounds);

  // The last round that actually has a duel_session, which is the only one
  // the room can render. Using playedRounds + 1 here left a decided match
  // pointing at a round that was never created — the referee stops creating
  // rounds the moment someone clinches — and the room sat on
  // "Préparation de la manche…" for ever, with the result unreachable. An
  // abandoned match hit the same wall.
  const createdRounds = rounds.filter((r) => r.sessionId !== null).length;

  return {
    id: match.id,
    code: match.code,
    hostUsername: match.hostUsername,
    guestUsername: match.guestUsername,
    status: match.status,
    mode: match.mode,
    timerSeconds: match.timerSeconds,
    roundsToWin: roundsToWin(match.maxRounds),
    maxRounds: match.maxRounds,
    hostWins,
    guestWins,
    matchWinner,
    // Choisies au salon de la manche 1, et valables pour tout le match : un
    // joueur ne rechoisit pas sa figure entre deux manches.
    hostAvatar: sessions.find((s) => s.matchRound === 1)?.hostAvatar ?? null,
    guestAvatar: sessions.find((s) => s.matchRound === 1)?.guestAvatar ?? null,
    rounds,
    activeRound: Math.max(1, createdRounds),
  };
}

/**
 * Ce qu'une lecture de salle de Playoffs peut donner. Même forme que du côté
 * du duel — voir `LectureDeSalle` dans lib/duel/etat.ts.
 */
export type LectureDuMatch =
  | { quoi: "introuvable" }
  | { quoi: "interdit" }
  | { quoi: "etat"; etat: DuelMatchState };

/**
 * L'état d'un match, pour qui a le droit de le voir — et le droit se vérifie
 * D'ABORD.
 *
 * La route calculait l'état entier — toutes les manches, toutes leurs notes —
 * puis rendait le 403 : n'importe quel compte connecté qui tape un identifiant
 * faisait travailler le serveur sur le match des autres, à chaque appel.
 *
 * L'arbitre avait reçu cette garde (`estDuMatch`), la lecture non ; et la
 * salle de duel a été corrigée la veille sans que sa jumelle le soit.
 */
export async function etatDuMatchPourLecteur(matchId: string, username: string): Promise<LectureDuMatch> {
  const db = getDuelDb();
  // Les deux noms, et rien d'autre : c'est tout ce qu'il faut pour savoir si
  // l'on continue.
  const qui = await db
    .select({ hostUsername: duelMatch.hostUsername, guestUsername: duelMatch.guestUsername })
    .from(duelMatch)
    .where(eq(duelMatch.id, matchId))
    .get();
  if (!qui) return { quoi: "introuvable" };
  if (qui.hostUsername !== username && qui.guestUsername !== username) return { quoi: "interdit" };

  const etat = await getDuelMatchState(matchId, username);
  return etat ? { quoi: "etat", etat } : { quoi: "introuvable" };
}

/**
 * Arbitre puis lit — ce que faisait l'ancienne fonction unique, et ce que la
 * route de sondage veut toujours. Conservée pour que les appelants n'aient pas
 * à connaître la séparation, comme `getDuelState` côté duel.
 */
export async function getDuelMatchState(matchId: string, arbitre?: string): Promise<DuelMatchState | null> {
  await refereeDuelMatch(matchId, arbitre);
  return readDuelMatchState(matchId);
}

export async function abandonDuelMatch(matchId: string, username: string) {
  const db = getDuelDb();
  // Same reasoning as duelForParticipant in lib/duel/queries.ts: a match id
  // is not a secret, so being signed in can't be what authorises ending
  // someone else's Best of X.
  const match = await db.select().from(duelMatch).where(eq(duelMatch.id, matchId)).get();
  if (!match) return;
  if (match.hostUsername !== username && match.guestUsername !== username) return;
  // Le résumé d'un match se lit sur un match « finished » : le passer à
  // « abandoned » le rendait inaccessible aux deux joueurs. Même raisonnement
  // que abandonDuel.
  if (match.status !== "waiting" && match.status !== "playing") return;
  await db.update(duelMatch).set({ status: "abandoned" as const }).where(eq(duelMatch.id, matchId)).run();
  const active = await db
    .select({ id: duelSession.id })
    .from(duelSession)
    .where(and(eq(duelSession.matchId, matchId), or(eq(duelSession.status, "waiting"), eq(duelSession.status, "playing"))))
    .all();
  if (active.length) {
    await db
      .update(duelSession)
      .set({ status: "abandoned" as const })
      .where(
        inArray(
          duelSession.id,
          active.map((s) => s.id),
        ),
      )
      .run();
  }
}

export interface DuelMatchHistoryRow {
  id: string;
  opponent: string | null;
  maxRounds: number;
  myWins: number;
  opponentWins: number;
  result: "win" | "loss" | "draw";
  createdAt: Date;
}

/** Past finished/abandoned matches this user played, most recent first — each row links to /duel/match/[id]. */
export async function listDuelMatchHistory(username: string): Promise<DuelMatchHistoryRow[]> {
  const db = getDuelDb();
  const matches = await db
    .select()
    .from(duelMatch)
    .where(
      and(
        or(eq(duelMatch.status, "finished"), eq(duelMatch.status, "abandoned")),
        or(eq(duelMatch.hostUsername, username), eq(duelMatch.guestUsername, username)),
      ),
    )
    .orderBy(desc(duelMatch.createdAt))
    .all();
  if (matches.length === 0) return [];

  const rows: DuelMatchHistoryRow[] = [];
  for (const match of matches) {
    const sessions = await db.select().from(duelSession).where(eq(duelSession.matchId, match.id)).all();
    const { hostWins, guestWins } = await scoreMatchRounds(db, match, sessions);
    const isHost = match.hostUsername === username;
    const myWins = isHost ? hostWins : guestWins;
    const opponentWins = isHost ? guestWins : hostWins;
    rows.push({
      id: match.id,
      // Nom lisible, pas identité technique — même raison que dans lib/duel/history.ts.
      opponent: playerName(isHost ? match.guestUsername : match.hostUsername),
      maxRounds: match.maxRounds,
      myWins,
      opponentWins,
      result: myWins > opponentWins ? "win" : myWins < opponentWins ? "loss" : "draw",
      createdAt: match.createdAt,
    });
  }
  return rows;
}
