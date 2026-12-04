import { and, desc, eq, gt, inArray, like, notLike } from "drizzle-orm";
import { DEMO_USERNAME_PREFIX, isDemoUsername } from "@/lib/auth/demo";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieMatch, partieMatchJoueur, partieReponse } from "@/lib/db/schema";
import { figureDuCompte } from "@/lib/figure/compte";
import { estFigure, figureDe, paireDe } from "@/lib/figure/figure";
import { BORNES, borner, formatDeMatch } from "@/lib/duel/bornes";
import { DUEL_COUNTDOWN_SECONDS, DUEL_TIMER_SECONDS, nextWholeSecond } from "@/lib/duel/chrono";
import { codeUnique } from "@/lib/duel/code";
import { getDuelDb } from "@/lib/duel/db";
import { pickDemoQuestionIds } from "@/lib/duel/demo-questions";
import { codeNormalise } from "@/lib/duel/entree";
import { lectureDe } from "@/lib/duel/lecture";
import type { MatchThemeMode } from "@/lib/duel/match-format";
import { langueDeLaPartie, type Langue } from "@/lib/i18n/langues";
import { getQuestionsByIds, pickDuelQuestions } from "@/lib/duel/question-pool";
import type { SessionQuestion } from "@/lib/quiz/queries";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { estBot, figuresDesBotsAReprendre, placesDeBots, prochainBot } from "@/lib/multi/bots";
import { type MancheNoteeMulti, manchesEnCache, mettreEnCacheManche } from "@/lib/multi/cache-manches";
import { deciderIssueDuMatchMulti, roundsToWin } from "@/lib/multi/match-format";
import { prendreUnePlace } from "@/lib/multi/place";
import {
  deciderEntreeMulti,
  joueursActifs,
  MULTI_MAX_JOUEURS,
  MULTI_MIN_JOUEURS,
  meneurDe,
  partieSArreteApresDepart,
  peutLancerMancheSuivante,
  salleOuverte,
} from "@/lib/multi/regles";
import { quitterPartie } from "@/lib/multi/salle";
import { classer, type LigneDeClassement, scorePartie } from "@/lib/multi/scoring";
import { resolveThemes } from "@/lib/multi/themes-du-match";

/**
 * Les Playoffs à plusieurs : un match n'est pas un moteur de jeu à part,
 * c'est une suite de `partie` ordinaires reliées par ce qui dépasse une
 * seule manche — calque des Playoffs du duel, retirés depuis, à un écart de fond près (voir
 * creerMancheDuMatch plus bas).
 */

/** Les places du salon d'un match — voir prendreUnePlace. */
const PLACES = { table: "partie_match_joueur", cle: "match_id" } as const;

async function uniqueMatchCode(db: DrizzleDb): Promise<string> {
  return codeUnique(
    async (c) => !!(await db.select({ id: partieMatch.id }).from(partieMatch).where(eq(partieMatch.code, c)).get()),
    "match",
  );
}

export async function joueursDuMatch(db: DrizzleDb, matchId: string) {
  return db
    .select()
    .from(partieMatchJoueur)
    .where(eq(partieMatchJoueur.matchId, matchId))
    .orderBy(partieMatchJoueur.joinedAtMs, partieMatchJoueur.id)
    .all();
}

/** Le match, et son roster — mais seulement pour quelqu'un qui en a fait partie. */
export async function matchPourJoueur(db: DrizzleDb, matchId: string, username: string) {
  const ligne = await db.select().from(partieMatch).where(eq(partieMatch.id, matchId)).get();
  if (!ligne) return null;
  const joueurs = await joueursDuMatch(db, matchId);
  if (!joueurs.some((j) => j.username === username)) return null;
  return { match: ligne, joueurs };
}

export interface CreerPartieMatchOptions {
  /** Impair — voir MATCH_ROUND_COUNTS dans lib/duel/match-format.ts. */
  maxRounds: number;
  /** Questions par manche — voir MATCH_ROUND_QUESTION_COUNTS. */
  roundQuestions: number;
  mode?: "qcm" | "libre";
  timerSeconds?: number;
  /** Comment les matières sont décidées — défaut : toutes, à chaque manche. */
  themeMode?: MatchThemeMode;
  /** Mode manuel seulement : un slug par manche, RANDOM_THEME pour en tirer une, ALL_THEMES pour les mélanger toutes. */
  themes?: string[];
  /** Des bots à la table dès la création. */
  bots?: number;
}

/**
 * Crée le match — et seulement le match : sa manche 1 n'existe pas encore.
 *
 * C'est l'écart de fond avec le duel. Une duel_session sert de salon à
 * elle-même, la manche 1 est donc créée à la création du match, avec
 * l'adversaire encore absent. Une partie à plusieurs ne peut pas faire ça :
 * lancer dès qu'il y a de quoi jouer fermerait la porte à qui rejoint
 * ensuite — exactement l'erreur qu'on vient de corriger dans la partie
 * rapide. Le salon du match (partie_match_joueur) vit donc AVANT toute
 * manche, et c'est lancerPartieMatch, un geste de l'hôte, qui crée la
 * manche 1.
 */
/** `langueDeLHote` : lue par l'action côté serveur — voir creerPartie. */
export async function creerPartieMatch(hote: string, options: CreerPartieMatchOptions, langueDeLHote: Langue = "fr") {
  const { themeMode = "all" } = options;
  // Bornés ici, et non seulement par les crans de l'écran — voir lib/duel/bornes.ts.
  const maxRounds = formatDeMatch(options.maxRounds);
  const roundQuestions = borner(options.roundQuestions, BORNES.questionsParManche);
  const timerSeconds = borner(options.timerSeconds ?? DUEL_TIMER_SECONDS, BORNES.chrono);
  const bots = borner(options.bots ?? 0, BORNES.bots);
  const isDemo = isDemoUsername(hote);
  const mode = isDemo ? "qcm" : (options.mode ?? "qcm");
  const langue: Langue = langueDeLHote;
  // Les comptes de démo jouent sur le pool local, qui n'a pas de thèmes.
  const themes = isDemo
    ? Array.from({ length: maxRounds }, () => null)
    : await resolveThemes(maxRounds, themeMode, options.themes, mode, langue);

  // Validée ici pour la manche 1 seulement — comme le duel, qui ne crée (et
  // ne peut donc échouer) que sur cette manche à la création. Les suivantes
  // échoueraient à leur tour, côté arbitre, si leur thème n'a rien à offrir ;
  // rare, et pas pire que ce que le duel accepte déjà.
  const premierTirage = isDemo
    ? pickDemoQuestionIds(roundQuestions)
    : await pickDuelQuestions(roundQuestions, mode, themes[0] ?? null, [], langue);
  if (premierTirage.length === 0) throw new Error("Aucune question disponible pour le thème de la manche 1.");

  const db = getDuelDb();
  const code = await uniqueMatchCode(db);
  const ligne = await db
    .insert(partieMatch)
    .values({ code, hostUsername: hote, maxRounds, roundQuestions, themes, mode, timerSeconds, langue })
    .returning()
    .get();

  const maintenant = Date.now();
  const figureDeLHote = await figureDuCompte(db, hote);
  await db
    .insert(partieMatchJoueur)
    .values([
      { matchId: ligne.id, username: hote, avatar: figureDeLHote, joinedAtMs: maintenant },
      // Arrivés une milliseconde après l'hôte, chacun la sienne — même
      // convention que creerPartie côté partie rapide. Les Playoffs sont un
      // mode classique, et y restent : `BORNES.bots` les tient à sept, donc à
      // un seul exemplaire par caractère. Aucun ne prend la silhouette de l'hôte.
      ...placesDeBots(bots, new Set([paireDe(figureDe(figureDeLHote, hote))])).map((p, i) => ({
        matchId: ligne.id,
        username: p.username,
        avatar: p.avatar,
        joinedAtMs: maintenant + 1 + i,
      })),
    ])
    .run();
  return { id: ligne.id, code: ligne.code };
}

export type RejoindrePartieMatchResult = { id: string } | { error: "not_found" | "full" };

async function entrerMatch(
  db: DrizzleDb,
  salle: typeof partieMatch.$inferSelect | undefined,
  arrivant: string,
): Promise<RejoindrePartieMatchResult> {
  const joueurs = salle ? await joueursDuMatch(db, salle.id) : [];
  const entree = deciderEntreeMulti(salle, joueurs, arrivant);
  if (entree.quoi === "introuvable") return { error: "not_found" };
  if (entree.quoi === "complet") return { error: "full" };
  if (entree.quoi === "prendre-une-place") {
    // Même écriture d'un seul tenant que le salon d'une partie rapide.
    const assis = await prendreUnePlace(db, PLACES, salle!.id, arrivant, await figureDuCompte(db, arrivant), Date.now(), MULTI_MAX_JOUEURS);
    if (!assis && !(await joueursDuMatch(db, salle!.id)).some((j) => j.username === arrivant)) return { error: "full" };
    if (assis) await rhabillerLesBotsDuMatch(db, salle!.id);
  }
  return { id: salle!.id };
}

export async function rejoindrePartieMatch(code: string, arrivant: string): Promise<RejoindrePartieMatchResult> {
  const db = getDuelDb();
  const salle = await db.select().from(partieMatch).where(eq(partieMatch.code, codeNormalise(code))).get();
  return entrerMatch(db, salle, arrivant);
}

const AGE_MAX_D_UN_SALON_MS = 60 * 60 * 1000;
const SALONS_REGARDES = 20;

/** Sans code : un salon de Playoffs récent qui attend encore — même règle que rejoindreDernierePartie. */
export async function rejoindreDernierPartieMatch(arrivant: string): Promise<RejoindrePartieMatchResult> {
  const db = getDuelDb();
  const motif = `${DEMO_USERNAME_PREFIX}%`;
  const salles = await db
    .select()
    .from(partieMatch)
    .where(
      and(
        eq(partieMatch.status, "waiting"),
        gt(partieMatch.createdAt, new Date(Date.now() - AGE_MAX_D_UN_SALON_MS)),
        isDemoUsername(arrivant) ? like(partieMatch.hostUsername, motif) : notLike(partieMatch.hostUsername, motif),
      ),
    )
    .orderBy(desc(partieMatch.createdAt))
    .limit(SALONS_REGARDES)
    .all();
  if (salles.length === 0) return { error: "not_found" };
  const inscrits = await db
    .select({ matchId: partieMatchJoueur.matchId, username: partieMatchJoueur.username })
    .from(partieMatchJoueur)
    .where(inArray(partieMatchJoueur.matchId, salles.map((s) => s.id)))
    .all();
  const id = salleOuverte(
    salles.map((s) => ({ id: s.id, joueurs: inscrits.filter((i) => i.matchId === s.id).map((i) => i.username) })),
    arrivant,
  );
  if (!id) return { error: "full" };
  return entrerMatch(db, salles.find((s) => s.id === id), arrivant);
}

/** Même chose que `choisirAvatarMulti`, pour un salon de Playoffs. */
export async function choisirAvatarMatch(matchId: string, username: string, figure: string) {
  if (!estFigure(figure)) return;
  const db = getDuelDb();
  const lue = await matchPourJoueur(db, matchId, username);
  if (!lue || lue.match.status !== "waiting") return;
  await db
    .update(partieMatchJoueur)
    .set({ avatar: figure })
    .where(and(eq(partieMatchJoueur.matchId, matchId), eq(partieMatchJoueur.username, username)))
    .run();
  await rhabillerLesBotsDuMatch(db, matchId);
}

/** Ce que l'hôte peut retoucher au salon des Playoffs. */
export interface ReglagesDuMatch {
  maxRounds?: number;
  roundQuestions?: number;
  timerSeconds?: number;
  /**
   * Le programme des matières, tiré à nouveau — le salon le règle depuis que
   * la configuration s'y est fondue (30 octobre 2026). Absent : inchangé.
   */
  themeMode?: MatchThemeMode;
  /** Mode manuel seulement, comme à la création — voir CreerPartieMatchOptions. */
  themes?: string[];
}

/**
 * Le programme des matières, ramené à un autre format.
 *
 * Les manches déjà décidées gardent leur matière — un programme choisi à la
 * main n'est pas redistribué parce qu'on passe d'un BO3 à un BO5 ; on coupe ce
 * qui dépasse, ou l'on complète par `tirer`, qui pioche les manches en plus.
 */
export function programmeAuFormat(
  themes: (string | null)[],
  maxRounds: number,
  tirer: (n: number) => (string | null)[],
): (string | null)[] {
  if (themes.length >= maxRounds) return themes.slice(0, maxRounds);
  return [...themes, ...tirer(maxRounds - themes.length)];
}

/**
 * L'hôte retouche les réglages au salon des Playoffs, avant la manche 1.
 *
 * Même garde que `modifierReglagesPartie` (lib/multi/salle.ts), mêmes bornes
 * qu'à la création. Rien d'autre à refaire : aucune manche n'existe avant le
 * lancement, et chacune lit le match quand elle se crée. Seul le programme
 * des matières suit le format (`programmeAuFormat`) ; les manches ajoutées se
 * tirent au hasard, comme celles qu'on n'avait pas choisies à la création.
 */
export async function modifierReglagesMatch(matchId: string, username: string, reglages: ReglagesDuMatch) {
  const db = getDuelDb();
  const lue = await matchPourJoueur(db, matchId, username);
  if (!lue || lue.match.status !== "waiting" || lue.match.hostUsername !== username) return;
  const m = lue.match;
  const maxRounds = reglages.maxRounds === undefined ? m.maxRounds : formatDeMatch(reglages.maxRounds);
  let themes = m.themes;
  if (reglages.themeMode !== undefined) {
    // Les comptes de démo jouent sur le pool local, qui n'a pas de matières.
    themes = isDemoUsername(m.hostUsername)
      ? Array.from({ length: maxRounds }, () => null)
      : await resolveThemes(maxRounds, reglages.themeMode, reglages.themes, m.mode, langueDeLaPartie(m));
  } else if (maxRounds !== m.maxRounds) {
    const manquantes = Math.max(0, maxRounds - m.themes.length);
    // Les comptes de démo jouent sur le pool local, qui n'a pas de matières.
    const tirees =
      manquantes === 0
        ? []
        : isDemoUsername(m.hostUsername)
          ? Array.from({ length: manquantes }, () => null)
          : await resolveThemes(manquantes, "random-per-round", undefined, m.mode, langueDeLaPartie(m));
    themes = programmeAuFormat(m.themes, maxRounds, () => tirees);
  }
  await db
    .update(partieMatch)
    .set({
      maxRounds,
      roundQuestions: borner(reglages.roundQuestions ?? m.roundQuestions, BORNES.questionsParManche),
      timerSeconds: borner(reglages.timerSeconds ?? m.timerSeconds, BORNES.chrono),
      themes,
    })
    .where(and(eq(partieMatch.id, matchId), eq(partieMatch.status, "waiting")))
    .run();
}

async function rhabillerLesBotsDuMatch(db: DrizzleDb, matchId: string) {
  const joueurs = await joueursDuMatch(db, matchId);
  for (const r of figuresDesBotsAReprendre(joueurs)) {
    await db
      .update(partieMatchJoueur)
      .set({ avatar: r.avatar })
      .where(and(eq(partieMatchJoueur.matchId, matchId), eq(partieMatchJoueur.username, r.username)))
      .run();
  }
}

export async function ajouterBotMatch(matchId: string, username: string) {
  const db = getDuelDb();
  const lue = await matchPourJoueur(db, matchId, username);
  if (!lue || lue.match.status !== "waiting" || lue.match.hostUsername !== username) return;
  if (lue.joueurs.length >= MULTI_MAX_JOUEURS) return;
  const silhouettes = new Set(lue.joueurs.map((j) => paireDe(figureDe(j.avatar, j.username))));
  const bot = prochainBot(lue.joueurs.map((j) => j.username), BORNES.bots.max, silhouettes);
  if (!bot) return;
  await prendreUnePlace(db, PLACES, matchId, bot.username, bot.avatar, Date.now(), MULTI_MAX_JOUEURS);
}

/** Le nombre de bots du salon des Playoffs, d'un geste — même règle que `reglerLesBots`. */
export async function reglerLesBotsMatch(matchId: string, username: string, cible: number) {
  const db = getDuelDb();
  const lue = await matchPourJoueur(db, matchId, username);
  if (!lue || lue.match.status !== "waiting" || lue.match.hostUsername !== username) return;
  const voulus = borner(cible, BORNES.bots);
  const bots = lue.joueurs.filter((j) => estBot(j.username));
  if (voulus < bots.length) {
    const partants = [...bots].sort((a, b) => b.joinedAtMs - a.joinedAtMs).slice(0, bots.length - voulus);
    await db
      .delete(partieMatchJoueur)
      .where(and(eq(partieMatchJoueur.matchId, matchId), inArray(partieMatchJoueur.username, partants.map((j) => j.username))))
      .run();
    return;
  }
  const presents = lue.joueurs.map((j) => j.username);
  const silhouettes = new Set(lue.joueurs.map((j) => paireDe(figureDe(j.avatar, j.username))));
  const maintenant = Date.now();
  for (let i = bots.length; i < voulus; i++) {
    const bot = prochainBot(presents, BORNES.bots.max, silhouettes);
    if (!bot) return;
    if (!(await prendreUnePlace(db, PLACES, matchId, bot.username, bot.avatar, maintenant + i, MULTI_MAX_JOUEURS))) return;
    presents.push(bot.username);
    silhouettes.add(paireDe(figureDe(bot.avatar, bot.username)));
  }
}

export async function retirerBotMatch(matchId: string, username: string, bot: string) {
  if (!estBot(bot)) return;
  const db = getDuelDb();
  const lue = await matchPourJoueur(db, matchId, username);
  if (!lue || lue.match.status !== "waiting" || lue.match.hostUsername !== username) return;
  await db
    .delete(partieMatchJoueur)
    .where(and(eq(partieMatchJoueur.matchId, matchId), eq(partieMatchJoueur.username, bot)))
    .run();
}

type MatchRow = typeof partieMatch.$inferSelect;

/**
 * Construit une manche, déjà en cours — jamais en attente.
 *
 * L'effectif passé est déjà celui qu'il faut : le salon du match, moins qui
 * l'a quitté en route (voir quitterPartieMatch). Rien à attendre, donc,
 * contrairement à une partie rapide ou à la manche 1 du duel — la manche
 * démarre au même instant que lancerPartie le ferait pour une partie déjà
 * pleine.
 */
async function creerMancheDuMatch(
  db: DrizzleDb,
  match: MatchRow,
  round: number,
  theme: string | null,
  roster: { username: string; avatar: string | null }[],
): Promise<void> {
  const isDemo = isDemoUsername(match.hostUsername);
  // Les questions des manches déjà jouées de CE match — voir pickDuelQuestions.
  const dejaPosees = (await db.select({ questionIds: partie.questionIds }).from(partie).where(eq(partie.matchId, match.id)).all()).flatMap(
    (r) => r.questionIds,
  );
  const questionIds = isDemo
    ? pickDemoQuestionIds(match.roundQuestions)
    : await pickDuelQuestions(match.roundQuestions, match.mode, theme, dejaPosees, langueDeLaPartie(match));
  if (questionIds.length === 0) throw new Error(`Aucune question disponible pour le thème de la manche ${round}.`);

  // Un code de plus, dans la même colonne que les parties rapides : il ne
  // sert jamais à l'écran (la manche naît déjà en cours, jamais en salon),
  // mais la colonne est NOT NULL UNIQUE et le veut quand même.
  const code = await codeUnique(
    async (c) => !!(await db.select({ id: partie.id }).from(partie).where(eq(partie.code, c)).get()),
    "partie",
  );
  const premiere = questionIds[0];
  const enonce = (await getQuestionsByIds([premiere], langueDeLaPartie(match))).get(premiere)?.question ?? "";

  // D'un seul tenant, la manche et son effectif : en deux écritures, une
  // coupure entre les deux laissait une manche sans joueurs, que tout le monde
  // se voyait refuser et que personne ne pouvait plus recréer — le match
  // restait figé pour toute la table.
  const id = crypto.randomUUID();
  const maintenant = Date.now();
  try {
    await db.batch([
      db.insert(partie).values({
        id,
        code,
        hostUsername: match.hostUsername,
        questionIds,
        mode: match.mode,
        timerSeconds: match.timerSeconds,
        theme: isDemo ? null : theme,
        status: "playing" as const,
        questionStartedAt: nextWholeSecond(Date.now() + DUEL_COUNTDOWN_SECONDS * 1000 + lectureDe(enonce)),
        matchId: match.id,
        matchRound: round,
        langue: langueDeLaPartie(match),
      }),
      db
        .insert(partieJoueur)
        .values(roster.map((j, i) => ({ partieId: id, username: j.username, avatar: j.avatar, joinedAtMs: maintenant + i }))),
    ]);
  } catch (erreur) {
    // Deux sondages peuvent décider tous deux « la manche N manque » : l'index
    // unique fait que seul le premier commit. Le second échoue d'un bloc, sans
    // rien avoir écrit, et relit l'état à jour au tour suivant.
    if (mancheDejaCreee(erreur)) return;
    throw erreur;
  }
}

/** L'index unique (match, manche) a refusé l'insertion : un autre sondage a créé la manche. */
function mancheDejaCreee(erreur: unknown): boolean {
  for (let e: unknown = erreur, i = 0; e instanceof Error && i < 5; e = e.cause, i++) {
    if (/UNIQUE constraint failed: partie\.match_id, partie\.match_round/.test(e.message)) return true;
  }
  return false;
}

/**
 * L'hôte lance : la manche 1 se crée à cet instant, avec l'effectif du
 * salon, figé pour tout le match.
 */
export async function lancerPartieMatch(matchId: string, username: string) {
  const db = getDuelDb();
  const lue = await matchPourJoueur(db, matchId, username);
  if (!lue || lue.match.status !== "waiting" || lue.match.hostUsername !== username) return;
  const actifs = joueursActifs(lue.joueurs);
  if (actifs.length < MULTI_MIN_JOUEURS) return;
  const roster = lue.joueurs.filter((j) => actifs.includes(j.username));
  await creerMancheDuMatch(db, lue.match, 1, lue.match.themes[0] ?? null, roster);
  await db
    .update(partieMatch)
    .set({ status: "playing" as const })
    .where(and(eq(partieMatch.id, matchId), eq(partieMatch.status, "waiting")))
    .run();
}

/**
 * Quitter le match.
 *
 * Diverge du duel, qui arrête tout dès qu'un des deux joueurs part — à
 * plusieurs, les autres continuent. En salon, on s'en va simplement (et
 * l'hôte qui part ferme le salon, comme quitterPartie). En jeu, on sort
 * proprement de la manche en cours (réutilise quitterPartie), et on se
 * marque `abandonne` au niveau du MATCH : c'est ce qui fait qu'on ne
 * réapparaît pas au roster des manches suivantes — la décision derrière
 * cette fonction.
 */
export async function quitterPartieMatch(matchId: string, username: string) {
  const db = getDuelDb();
  const lue = await matchPourJoueur(db, matchId, username);
  if (!lue) return;
  const { match, joueurs } = lue;

  if (match.status === "waiting") {
    if (match.hostUsername === username) {
      await db.update(partieMatch).set({ status: "abandoned" as const }).where(eq(partieMatch.id, matchId)).run();
    } else {
      await db
        .delete(partieMatchJoueur)
        .where(and(eq(partieMatchJoueur.matchId, matchId), eq(partieMatchJoueur.username, username)))
        .run();
    }
    return;
  }
  if (match.status !== "playing") return;

  // La manche vivante : la plus récente créée pour ce match. Il y en a au
  // plus une à la fois — l'arbitre n'en crée une nouvelle qu'une fois la
  // précédente terminée.
  const mancheEnCours = await db
    .select({ id: partie.id, status: partie.status })
    .from(partie)
    .where(eq(partie.matchId, matchId))
    .orderBy(desc(partie.matchRound))
    .limit(1)
    .get();
  if (mancheEnCours && mancheEnCours.status === "playing") {
    await quitterPartie(mancheEnCours.id, username);
  }

  await db
    .update(partieMatchJoueur)
    .set({ abandonne: true })
    .where(and(eq(partieMatchJoueur.matchId, matchId), eq(partieMatchJoueur.username, username)))
    .run();
  const restants = joueursActifs(joueurs).filter((u) => u !== username);
  if (partieSArreteApresDepart(restants)) {
    await db
      .update(partieMatch)
      .set({ status: "abandoned" as const })
      .where(and(eq(partieMatch.id, matchId), eq(partieMatch.status, "playing")))
      .run();
  }
}

export interface PartieMatchRoundInfo {
  round: number;
  theme: string | null;
  partieId: string | null;
  status: "waiting" | "playing" | "finished" | "abandoned" | null;
  /** Le rang 1 du classement de cette manche — null s'il est partagé, ou si la manche n'est pas encore jouée. */
  winner: string | null;
  /** Le classement complet, pour le résumé du match — null tant que la manche n'est pas finie. */
  classement: LigneDeClassement[] | null;
  questionCount: number | null;
}

/** Note une manche terminée, et la retient — même raisonnement que noterLaManche côté duel. */
function noterLaManche(
  partieId: string,
  roster: string[],
  questionIds: string[],
  reponses: (typeof partieReponse.$inferSelect)[],
  limitFor: (qid: string) => number,
): MancheNoteeMulti {
  const scores = scorePartie(questionIds, roster, reponses, limitFor);
  const classement = classer(scores);
  const premiers = classement.filter((l) => l.rang === 1);
  const note: MancheNoteeMulti = { classement, winner: premiers.length === 1 ? premiers[0].username : null };
  mettreEnCacheManche(partieId, note);
  return note;
}

/**
 * Pure — ne crée aucune manche. Parcourt chaque emplacement de manche que le
 * format autorise, note celles qui ont une `partie` terminée, laisse les
 * autres vides. Partagé entre la lecture d'état (qui ajoute l'arbitrage) et
 * un futur historique, comme scoreMatchRounds côté duel.
 */
async function scoreMatchRounds(
  db: DrizzleDb,
  match: MatchRow,
  rounds: (typeof partie.$inferSelect)[],
): Promise<{ rounds: PartieMatchRoundInfo[]; wins: Map<string, number>; playedRounds: number }> {
  const finies = rounds.filter((r) => r.status === "finished");
  const dejaNotees = manchesEnCache(finies.map((r) => r.id));
  const aNoter = finies.filter((r) => !dejaNotees.has(r.id));

  const rosterParManche = new Map<string, string[]>();
  const reponsesParManche = new Map<string, (typeof partieReponse.$inferSelect)[]>();
  // Les vraies questions, pour la même limite que celle qui a fermé chaque
  // question pendant la manche (questionTimerSeconds allonge le temps sur un
  // énoncé long ou une image dans les parties d'avant le 30 septembre 2026 —
  // la passer à null y renonce silencieusement, et désaccorde le classement de
  // ce qu'a vécu la manche).
  const byId: Map<string, SessionQuestion> = aNoter.length
    ? await getQuestionsByIds([...new Set(aNoter.flatMap((r) => r.questionIds))], langueDeLaPartie(match))
    : new Map();
  if (aNoter.length) {
    const joueurs = await db
      .select({ partieId: partieJoueur.partieId, username: partieJoueur.username })
      .from(partieJoueur)
      .where(inArray(partieJoueur.partieId, aNoter.map((r) => r.id)))
      .all();
    for (const j of joueurs) rosterParManche.set(j.partieId, [...(rosterParManche.get(j.partieId) ?? []), j.username]);

    const reponses = await db
      .select()
      .from(partieReponse)
      .where(inArray(partieReponse.partieId, aNoter.map((r) => r.id)))
      .all();
    for (const r of reponses) reponsesParManche.set(r.partieId, [...(reponsesParManche.get(r.partieId) ?? []), r]);
  }

  const rondes: PartieMatchRoundInfo[] = [];
  const wins = new Map<string, number>();
  let playedRounds = 0;

  for (let round = 1; round <= match.maxRounds; round++) {
    const p = rounds.find((r) => r.matchRound === round);
    if (!p) {
      // Le thème n'est délibérément pas rendu ici pour une manche qui n'a pas
      // encore commencé — même raison que côté duel : ne jamais le laisser
      // fuiter avant que le joueur ne puisse le voir à l'écran.
      rondes.push({ round, theme: null, partieId: null, status: null, winner: null, classement: null, questionCount: null });
      continue;
    }

    let winner: string | null = null;
    let classement: LigneDeClassement[] | null = null;

    if (p.status === "finished") {
      playedRounds++;
      const note =
        dejaNotees.get(p.id) ??
        noterLaManche(
          p.id,
          rosterParManche.get(p.id) ?? [],
          p.questionIds,
          reponsesParManche.get(p.id) ?? [],
          (qid) => questionTimerSeconds(byId.get(qid) ?? null, p) * 1000,
        );
      winner = note.winner;
      classement = note.classement;
      if (winner) wins.set(winner, (wins.get(winner) ?? 0) + 1);
    } else if (p.status === "abandoned") {
      // Compte dans le budget de manches sans créditer personne — même
      // traitement qu'une égalité de points.
      playedRounds++;
    }

    rondes.push({
      round,
      theme: p.theme,
      partieId: p.id,
      status: p.status,
      winner,
      classement,
      questionCount: p.questionIds.length,
    });
  }

  return { rounds: rondes, wins, playedRounds };
}

/** Qui a le droit de faire avancer ce match. Absent : l'appelant ne se nomme pas, donc on ne lui refuse rien. */
function estDuMatchMulti(joueurs: { username: string }[], arbitre: string | undefined): boolean {
  return arbitre === undefined || joueurs.some((j) => j.username === arbitre);
}

export interface PartieMatchJoueurVu {
  username: string;
  avatar: string | null;
  abandonne: boolean;
}

export interface PartieMatchState {
  id: string;
  code: string;
  hostUsername: string;
  status: "waiting" | "playing" | "finished" | "abandoned";
  mode: "qcm" | "libre";
  timerSeconds: number;
  roundsToWin: number;
  maxRounds: number;
  roundQuestions: number;
  joueurs: PartieMatchJoueurVu[];
  wins: Record<string, number>;
  /** null tant que le match continue ; sinon les vainqueurs — un seul en temps normal, plusieurs si partagé. */
  matchWinner: string[] | null;
  rounds: PartieMatchRoundInfo[];
  /** 1-based : la manche à afficher — celle en cours, ou la dernière qui existe une fois le match joué. */
  activeRound: number;
  /** Qui lance la manche suivante — voir peutLancerMancheSuivante. Null s'il ne reste aucun humain. */
  meneur: string | null;
  /**
   * Toutes les manches piochent dans toutes les matières. Le salon le dit à
   * qui attend ; une matière par manche, elle, reste secrète jusqu'à sa
   * manche — le programme précis n'est donc jamais envoyé.
   */
  matieresMelangees: boolean;
}

/**
 * Fait avancer le match : l'arrête quand il est décidé, ou quand il ne reste
 * plus assez de monde. Seule fonction qui écrit le statut d'un match en cours.
 *
 * Elle ne crée plus la manche suivante. Elle le faisait à la dernière réponse
 * de la précédente, et la manche naissait déjà en cours, chrono lancé,
 * pendant que tout le monde regardait encore le projecteur : la première
 * question expirait avant d'avoir été vue. C'est maintenant un geste — voir
 * lancerMancheSuivante.
 */
/** Ce que l'arbitre du match a lu, quand il n'a rien écrit : la lecture de l'état s'en sert. */
export interface LuDuMatch {
  match: typeof partieMatch.$inferSelect;
  joueurs: Awaited<ReturnType<typeof joueursDuMatch>>;
  rounds: (typeof partie.$inferSelect)[];
}

export async function arbitrerPartieMatch(matchId: string, arbitre?: string): Promise<LuDuMatch | null> {
  const db = getDuelDb();
  const match = await db.select().from(partieMatch).where(eq(partieMatch.id, matchId)).get();
  if (!match || match.status === "abandoned" || match.status === "waiting") return null;
  const joueurs = await joueursDuMatch(db, matchId);
  if (!estDuMatchMulti(joueurs, arbitre)) return null;

  const rounds = await db.select().from(partie).where(eq(partie.matchId, matchId)).all();
  const { wins, playedRounds } = await scoreMatchRounds(db, match, rounds);

  const roster = joueurs.map((j) => j.username);
  const issue = deciderIssueDuMatchMulti(wins, roster, playedRounds, match.maxRounds);
  let status: typeof partieMatch.$inferSelect.status = match.status;
  if (issue) status = "finished";
  else if (partieSArreteApresDepart(joueursActifs(joueurs))) status = "abandoned";

  if (status !== match.status) {
    await db
      .update(partieMatch)
      .set({ status })
      .where(and(eq(partieMatch.id, matchId), eq(partieMatch.status, match.status)))
      .run();
    return null;
  }
  return { match, joueurs, rounds };
}

/**
 * Lance la manche suivante — le geste qui remplace la création automatique.
 *
 * Le meneur le fait depuis le classement de la manche qui s'achève ; les
 * autres après un délai, si le meneur ne le fait pas (voir
 * peutLancerMancheSuivante). La manche naît en cours, son chrono partant
 * après le décompte : tous les écrans la suivent au sondage suivant, et
 * personne n'y arrive avec une question déjà entamée.
 *
 * Deux lancements qui se croisent n'en créent qu'une : l'index unique
 * (match, manche) ne laisse commiter que le premier — voir creerMancheDuMatch.
 */
export async function lancerMancheSuivante(matchId: string, username: string): Promise<void> {
  const db = getDuelDb();
  const lue = await matchPourJoueur(db, matchId, username);
  if (!lue || lue.match.status !== "playing") return;
  const { match, joueurs } = lue;

  const rounds = await db.select().from(partie).where(eq(partie.matchId, matchId)).all();
  const derniere = rounds.reduce<(typeof rounds)[number] | undefined>(
    (plus, r) => (!plus || (r.matchRound ?? 0) > (plus.matchRound ?? 0) ? r : plus),
    undefined,
  );
  if (!derniere) return;
  const vue = { ...derniere, questionCount: derniere.questionIds.length };
  if (!peutLancerMancheSuivante(vue, match.hostUsername, joueurs, username, Date.now())) return;

  // Un match déjà décidé n'a pas de manche suivante : c'est le résumé qui vient.
  const { wins, playedRounds } = await scoreMatchRounds(db, match, rounds);
  if (deciderIssueDuMatchMulti(wins, joueurs.map((j) => j.username), playedRounds, match.maxRounds)) return;

  const suivante = (derniere.matchRound ?? 0) + 1;
  if (suivante > match.maxRounds) return;
  const actifs = joueursActifs(joueurs);
  if (partieSArreteApresDepart(actifs)) return;
  const roster = joueurs.filter((j) => actifs.includes(j.username));
  await creerMancheDuMatch(db, match, suivante, match.themes[suivante - 1] ?? null, roster);
}

/** Lit l'état du match pour la salle. N'écrit rien, jamais. */
export async function lirePartieMatch(matchId: string, deja?: LuDuMatch | null): Promise<PartieMatchState | null> {
  const db = getDuelDb();
  const match = deja?.match ?? (await db.select().from(partieMatch).where(eq(partieMatch.id, matchId)).get());
  if (!match) return null;

  const joueurs = deja?.joueurs ?? (await joueursDuMatch(db, matchId));
  const rounds = deja?.rounds ?? (await db.select().from(partie).where(eq(partie.matchId, matchId)).all());
  const { rounds: roundInfos, wins, playedRounds } = await scoreMatchRounds(db, match, rounds);

  const roster = joueurs.map((j) => j.username);
  const matchWinner =
    match.status === "abandoned" ? null : deciderIssueDuMatchMulti(wins, roster, playedRounds, match.maxRounds);

  const createdRounds = roundInfos.filter((r) => r.partieId !== null).length;

  return {
    id: match.id,
    code: match.code,
    hostUsername: match.hostUsername,
    status: match.status,
    mode: match.mode,
    timerSeconds: match.timerSeconds,
    roundsToWin: roundsToWin(match.maxRounds),
    maxRounds: match.maxRounds,
    roundQuestions: match.roundQuestions,
    joueurs: joueurs.map((j) => ({ username: j.username, avatar: j.avatar, abandonne: j.abandonne })),
    wins: Object.fromEntries(wins),
    matchWinner,
    rounds: roundInfos,
    activeRound: Math.max(1, createdRounds),
    meneur: meneurDe(match.hostUsername, joueurs),
    matieresMelangees: match.themes.every((t) => t === null),
  };
}

export type LecturePartieMatch = { quoi: "introuvable" } | { quoi: "interdit" } | { quoi: "etat"; etat: PartieMatchState };

/**
 * L'état du match, pour qui a le droit de le voir — vérifié AVANT le
 * travail, même raison que etatDuMatchPourLecteur côté duel : sans ça,
 * n'importe quel compte connecté qui tape un identifiant ferait recalculer
 * toutes les manches d'un match qui n'est pas le sien.
 */
export async function etatPartieMatchPourLecteur(matchId: string, username: string): Promise<LecturePartieMatch> {
  const db = getDuelDb();
  const joueurs = await db
    .select({ username: partieMatchJoueur.username })
    .from(partieMatchJoueur)
    .where(eq(partieMatchJoueur.matchId, matchId))
    .all();
  if (joueurs.length === 0) {
    const existe = await db.select({ id: partieMatch.id }).from(partieMatch).where(eq(partieMatch.id, matchId)).get();
    if (!existe) return { quoi: "introuvable" };
  }
  if (!joueurs.some((j) => j.username === username)) return { quoi: "interdit" };

  const etat = await getPartieMatchState(matchId, username);
  return etat ? { quoi: "etat", etat } : { quoi: "introuvable" };
}

/**
 * Arbitre puis lit — ce que la route de sondage veut toujours.
 *
 * La lecture reprend ce que l'arbitre vient de lire, sauf s'il a écrit : le
 * match, ses joueurs et ses manches se relisaient sinon deux fois par relevé.
 */
export async function getPartieMatchState(matchId: string, arbitre?: string): Promise<PartieMatchState | null> {
  return lirePartieMatch(matchId, await arbitrerPartieMatch(matchId, arbitre));
}
