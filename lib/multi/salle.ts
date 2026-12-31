import { themeRecevable } from "@/lib/quiz/matieres";
import { and, desc, eq, gt, inArray, isNull, like, notLike } from "drizzle-orm";
import { DEMO_USERNAME_PREFIX, isDemoUsername } from "@/lib/auth/demo";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur } from "@/lib/db/schema";
import { BORNES, borner } from "@/lib/duel/bornes";
import { AVANCE_DU_DEPART_MS, DUEL_COUNTDOWN_SECONDS, DUEL_TIMER_SECONDS, nextWholeSecond } from "@/lib/duel/chrono";
import { codeUnique } from "@/lib/duel/code";
import { getDuelDb } from "@/lib/duel/db";
import { codeNormalise } from "@/lib/duel/entree";
import { lectureDe } from "@/lib/duel/lecture";
import { langueDeLaPartie, type Langue } from "@/lib/i18n/langues";
import { getQuestionsByIds, tirerPourLaPartie } from "@/lib/duel/question-pool";
import { figureDuCompte } from "@/lib/figure/compte";
import { estFigure, figureDe, paireDe } from "@/lib/figure/figure";
import { emoteParTexte, peutEmettre } from "@/lib/figure/emotes";
import { estBot, figuresDesBotsAReprendre, placesDeBots, prochainBot } from "@/lib/multi/bots";
import { estLaTele, peutPiloter, peutVoirLaSalle } from "@/lib/multi/ecran-tele";
import { prendreUnePlace } from "@/lib/multi/place";
import {
  bornesDesBots,
  DEPART_DU_REVEAL_MS,
  deciderEntreeMulti,
  estUnMode,
  joueursActifs,
  modeDeLaPartie,
  type ModeDePartie,
  plafondDe,
  MULTI_MIN_JOUEURS,
  partieSArreteApresDepart,
  salleOuverte,
} from "@/lib/multi/regles";
import { dureeDeRevelation, dureeDuBalayage, PASSAGE_D_ENTREE_MS, survivants } from "@/lib/multi/royale";

/**
 * Le salon d'une partie à plusieurs : la créer, y entrer, choisir sa figure,
 * la lancer, la quitter.
 *
 * Mêmes précautions que le salon du duel avait, et pour les
 * mêmes raisons : chaque fonction est une action serveur, donc une adresse
 * qu'on peut appeler à la main, et vérifie elle-même qui la demande.
 */

/** Les places d'une partie rapide — voir prendreUnePlace. */
const PLACES = { table: "partie_joueur", cle: "partie_id" } as const;

/**
 * `en-cours` : une partie devant une télé qui se joue déjà. Le téléphone qui
 * arrive en retard attend la suivante — « Rejouer » y fera entrer son lien.
 */
export type RejoindrePartieResult = { id: string } | { error: "not_found" | "full" | "en-cours" };

export interface CreerPartieOptions {
  count?: number;
  timerSeconds?: number;
  theme?: string | null;
  /** Des bots à la table dès la création — pour jouer seul, ou voir le projecteur à huit. */
  bots?: number;
  /** Le mode de jeu. `royale` distribue des vies et élimine ; `classique` est le défaut. */
  mode?: ModeDePartie;
  /** Les vies distribuées au départ d'une royale. Sans effet ailleurs. */
  viesInitiales?: number;
}

/**
 * La partie, et ses joueurs — mais seulement pour quelqu'un qui en fait
 * partie : un joueur assis, ou la télé de la salle (lib/multi/ecran-tele.ts),
 * qui n'est pas assise et garde la main.
 */
export async function partiePourJoueur(db: DrizzleDb, partieId: string, username: string) {
  const ligne = await db.select().from(partie).where(eq(partie.id, partieId)).get();
  if (!ligne) return null;
  const joueurs = await joueursDe(db, partieId);
  if (!peutVoirLaSalle(ligne, joueurs, username)) return null;
  return { partie: ligne, joueurs };
}

/**
 * La ligne de ce joueur dans cette partie, et rien d'autre.
 *
 * `partiePourJoueur` lit les N lignes de joueurs pour vérifier une
 * appartenance. C'était sans conséquence à huit ; à cinquante, c'est le chemin
 * d'écriture le plus chaud du Battle Royale — cinquante réponses postées dans
 * la dernière seconde du chrono, deux mille six cents lignes lues en rafale —
 * pour une question à laquelle une seule ligne répond. `abandonne` et `vies`
 * y sont, c'est tout ce que regardent repondreMulti et miserMulti.
 */
export async function membreDe(db: DrizzleDb, partieId: string, username: string) {
  return (
    (await db
      .select()
      .from(partieJoueur)
      .where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, username)))
      .get()) ?? null
  );
}

export async function joueursDe(db: DrizzleDb, partieId: string) {
  return db
    .select()
    .from(partieJoueur)
    .where(eq(partieJoueur.partieId, partieId))
    .orderBy(partieJoueur.joinedAtMs, partieJoueur.id)
    .all();
}

/**
 * `langue` est celle de l'hôte, lue par l'action côté serveur — jamais dans les
 * options, qui viennent du navigateur. La partie s'y tire et s'y corrige ; chacun
 * la lit dans la sienne (lib/multi/langue-du-lecteur.ts).
 * `dejaATable` : qui jouera sans être l'hôte, pour ne pas leur reposer leurs
 * questions récentes (tirerPourLaPartie).
 */
export async function creerPartie(
  hote: string,
  options: CreerPartieOptions = {},
  langueDeLHote: Langue = "fr",
  dejaATable: readonly string[] = [],
) {
  // La matière vient du navigateur : voir themeRecevable.
  const theme = themeRecevable(options.theme);
  // Bornés ici, et non seulement par les crans de l'écran — voir lib/duel/bornes.ts.
  const count = borner(options.count ?? BORNES.questions.defaut, BORNES.questions);
  const timerSeconds = borner(options.timerSeconds ?? DUEL_TIMER_SECONDS, BORNES.chrono);
  // Le mode aussi est borné — voir estUnMode : un mode inconnu rendait le
  // plafond du salon indéfini, et le salon injoignable.
  const modeDeJeu = estUnMode(options.mode) ? options.mode : "classique";
  // Le mode d'abord : c'est lui qui dit combien de bots la table accepte.
  const bots = borner(options.bots ?? 0, bornesDesBots(modeDeJeu));
  // Bornées comme count, timerSeconds et bots — voir lib/duel/bornes.ts :
  // c'est une action serveur, `viesInitiales: 9999` s'écrivait telle quelle.
  // La colonne a le même défaut que BORNES.vies.defaut, mais on l'écrit quand
  // même : c'est `viesInitiales` qui fait foi si elle change.
  const vies = borner(options.viesInitiales ?? BORNES.vies.defaut, BORNES.vies);
  const langue: Langue = langueDeLHote;
  // Un invité devant un corpus vide tire dans le lot de démonstration, sans
  // matière — voir tirerPourLaPartie.
  const { questionIds, theme: matiere } = await tirerPourLaPartie(hote, count, "qcm", theme, [], langue, dejaATable);
  if (questionIds.length === 0) throw new Error("Aucune question disponible pour ce thème.");
  const db = getDuelDb();
  const code = await codeUnique(
    async (c) => !!(await db.select({ id: partie.id }).from(partie).where(eq(partie.code, c)).get()),
    "partie",
  );
  // D'un seul tenant, la salle et son effectif : en deux écritures, une
  // coupure entre les deux laissait une salle sans hôte, que « Rejoindre »
  // sans code proposait ensuite. L'identifiant est donc tiré ici.
  const id = crypto.randomUUID();
  const maintenant = Date.now();
  // La figure de l'hôte vient de son compte ; aucun bot ne prendra sa
  // silhouette.
  const figureDeLHote = await figureDuCompte(db, hote);
  const silhouettes = new Set([paireDe(figureDe(figureDeLHote, hote))]);
  await db.batch([
    db.insert(partie).values({
      id,
      code,
      hostUsername: hote,
      questionIds,
      mode: "qcm",
      timerSeconds,
      theme: matiere,
      modeDeJeu,
      viesInitiales: modeDeJeu === "royale" ? vies : null,
      langue,
    }),
    db.insert(partieJoueur).values([
      { partieId: id, username: hote, avatar: figureDeLHote, joinedAtMs: maintenant, vies },
      // Arrivés une milliseconde après l'hôte, chacun la sienne : l'ordre du
      // salon est celui des exemplaires — les sept caractères, puis leurs
      // copies. Le compte est déjà borné par le mode ; `placesDeBots` ne
      // laisse de toute façon pas deux bots sous la même silhouette.
      ...placesDeBots(bots, silhouettes).map((p, i) => ({
        partieId: id,
        username: p.username,
        avatar: p.avatar,
        joinedAtMs: maintenant + 1 + i,
        vies,
      })),
    ]),
  ]);
  return { id, code };
}

/** Assez pour suivre une soirée de « Rejouer » : au-delà, le lien est trop vieux. */
const RELANCES_SUIVIES = 20;

async function entrer(db: DrizzleDb, salle: typeof partie.$inferSelect | undefined, arrivant: string): Promise<RejoindrePartieResult> {
  // Le lien d'une partie que la télé a relancée mène à la suivante : le QR
  // code photographié au début de la soirée sert encore à la fin.
  for (let i = 0; i < RELANCES_SUIVIES && salle?.partieSuivante; i++) {
    salle = await db.select().from(partie).where(eq(partie.id, salle.partieSuivante)).get();
  }
  const joueurs = salle ? await joueursDe(db, salle.id) : [];
  const mode = modeDeLaPartie(salle);
  // La télé repasse par le lien d'invitation (son QR code, un onglet rouvert) :
  // elle retrouve sa salle sans s'y asseoir.
  if (salle && estLaTele(salle, arrivant)) return { id: salle.id };
  // Arrivé pendant la partie, devant une télé : ni « introuvable » ni une
  // place, mais la suivante — la page d'invitation attend « Rejouer ». Qui a
  // été sorti de la table en route (retirerDeLaTable) aussi : sa place est
  // perdue pour cette partie, pas pour la soirée.
  if (salle?.ecranTele && salle.status !== "waiting" && salle.status !== "abandoned" && !joueurs.some((j) => j.username === arrivant && !j.abandonne)) {
    return { error: "en-cours" };
  }
  const entree = deciderEntreeMulti(salle, joueurs, arrivant, mode);
  if (entree.quoi === "introuvable") return { error: "not_found" };
  if (entree.quoi === "complet") return { error: "full" };
  if (entree.quoi === "prendre-une-place") {
    // Compter et s'asseoir d'une seule écriture : voir prendreUnePlace. Si
    // quelqu'un a pris la dernière place entre-temps, on le dit plutôt que
    // d'ouvrir une salle où l'on n'est pas.
    // Avec la figure de son compte : plus rien à choisir en arrivant.
    const assis = await prendreUnePlace(
      db,
      PLACES,
      salle!.id,
      arrivant,
      await figureDuCompte(db, arrivant),
      Date.now(),
      plafondDe(mode),
      salle!.viesInitiales,
    );
    if (!assis && !(await joueursDe(db, salle!.id)).some((j) => j.username === arrivant)) return { error: "full" };
    if (assis) await rhabillerLesBots(db, salle!.id);
  }
  return { id: salle!.id };
}

export async function rejoindrePartie(code: string, arrivant: string): Promise<RejoindrePartieResult> {
  const db = getDuelDb();
  const salle = await db.select().from(partie).where(eq(partie.code, codeNormalise(code))).get();
  return entrer(db, salle, arrivant);
}

/** Un salon plus vieux que ça a été oublié ouvert : on n'y fait plus entrer personne sans son code. */
const AGE_MAX_D_UN_SALON_MS = 60 * 60 * 1000;
/** Assez pour trouver une place quand les plus récents sont pleins. */
const SALONS_REGARDES = 20;

/**
 * Faire de son écran la télé du salon, ou le rendre à la table.
 *
 * Seulement l'hôte, seulement au salon, et seulement en partie rapide : la
 * royale se joue à cinquante, chacun chez soi, et une manche de Playoffs
 * hérite de la table du match.
 *
 * En télé, l'hôte quitte sa place — il ne sera ni classé ni attendu. Revenu à
 * la table, il reprend une place avec la figure de son compte, s'il en reste
 * une : des téléphones ont pu remplir les huit entre-temps, et on le dit
 * plutôt que de pousser quelqu'un dehors.
 */
export async function basculerEcranTele(partieId: string, username: string, tele: boolean): Promise<{ ok: true } | { refus: "complet" | "interdit" }> {
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue) return { refus: "interdit" };
  const { partie: p, joueurs } = lue;
  if (p.status !== "waiting" || p.hostUsername !== username || p.matchId || modeDeLaPartie(p) !== "classique") return { refus: "interdit" };
  if (!!p.ecranTele === tele) return { ok: true };
  if (tele) {
    await db.batch([
      db.update(partie).set({ ecranTele: true }).where(and(eq(partie.id, partieId), eq(partie.status, "waiting"))),
      db.delete(partieJoueur).where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, username))),
    ]);
    return { ok: true };
  }
  const assis = await prendreUnePlace(
    db,
    PLACES,
    partieId,
    username,
    await figureDuCompte(db, username),
    Date.now(),
    plafondDe("classique"),
    p.viesInitiales,
  );
  if (!assis && !joueurs.some((j) => j.username === username)) return { refus: "complet" };
  await db.update(partie).set({ ecranTele: false }).where(eq(partie.id, partieId)).run();
  await rhabillerLesBots(db, partieId);
  return { ok: true };
}

/**
 * Devant une télé, faire sortir quelqu'un de la table : un téléphone parti
 * pour de bon (batterie, appel, départ) ferait attendre toute la table
 * jusqu'au repli du chrono, à chaque question.
 *
 * La télé ou le chef de table, jamais sur soi-même ; un bot sort par
 * retirerBot. C'est le départ ordinaire, comme si la personne avait quitté
 * (quitterPartie) : au salon on libère la place, en jeu on la marque partie.
 */
export async function retirerDeLaTable(partieId: string, username: string, cible: string) {
  if (cible === username || estBot(cible)) return;
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue || !lue.partie.ecranTele || !peutPiloter(lue.partie, lue.joueurs, username)) return;
  if (!lue.joueurs.some((j) => j.username === cible && !j.abandonne)) return;
  await quitterPartie(partieId, cible);
}

/**
 * « Rejouer », devant une télé : un nouveau salon, réglé comme celui-ci, où
 * toute la table est déjà assise. Personne ne rescanne : les téléphones qui
 * sondent encore la partie finie lisent `partieSuivante` et y passent.
 *
 * Une seule suite par partie : la télé et le chef de table peuvent appuyer
 * ensemble, et la seconde demande retrouve la suite de la première au lieu
 * d'en ouvrir une autre (l'écriture ne vaut que si la place est libre).
 */
export async function rejouerALaTele(partieId: string, username: string): Promise<{ id: string } | { refus: "interdit" }> {
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue) return { refus: "interdit" };
  const { partie: p, joueurs } = lue;
  if (!p.ecranTele || p.status !== "finished" || !peutPiloter(p, joueurs, username)) return { refus: "interdit" };
  if (p.partieSuivante) return { id: p.partieSuivante };

  const bots = joueurs.filter((j) => estBot(j.username));
  const restent = joueurs.filter((j) => !estBot(j.username) && !j.abandonne);
  const { id } = await creerPartie(
    p.hostUsername,
    { count: p.questionIds.length, timerSeconds: p.timerSeconds, theme: p.theme, bots: bots.length },
    langueDeLaPartie(p),
    // La télé n'est assise nulle part : sans la table, la partie qui vient de
    // finir ne comptait pas, et ses questions pouvaient revenir aussitôt.
    restent.map((j) => j.username),
  );
  // La télé ne s'assied pas ; la table, si — dans l'ordre d'arrivée, donc
  // avec le même chef de table, et chacun avec sa figure de la partie.
  const maintenant = Date.now();
  await db.batch([
    db.update(partie).set({ ecranTele: true }).where(eq(partie.id, id)),
    db.delete(partieJoueur).where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, p.hostUsername))),
    ...restent.map((j, i) =>
      db.insert(partieJoueur).values({ partieId: id, username: j.username, avatar: j.avatar, joinedAtMs: maintenant - restent.length + i }),
    ),
  ]);
  await rhabillerLesBots(db, id);
  const liee = await db
    .update(partie)
    .set({ partieSuivante: id })
    .where(and(eq(partie.id, partieId), isNull(partie.partieSuivante)))
    .run();
  if (liee.rowsAffected > 0) return { id };
  // L'autre appui est passé entre-temps : on ferme notre doublon et on rejoint le sien.
  await db.update(partie).set({ status: "abandoned" as const }).where(eq(partie.id, id)).run();
  const gagnante = await db.select({ suite: partie.partieSuivante }).from(partie).where(eq(partie.id, partieId)).get();
  return gagnante?.suite ? { id: gagnante.suite } : { refus: "interdit" };
}

/**
 * Sans code : un salon récent qui attend encore, DU MÊME MODE — voir
 * salleOuverte.
 *
 * Sans ce filtre, « Rejoindre » d'un champ vide pouvait asseoir quelqu'un
 * dans une royale à cinquante en venant de l'écran du Multijoueur classique
 * — et l'inverse. `mode` par défaut à `classique` : c'est celui de l'écran du
 * Multijoueur ; celui de la royale passe le sien.
 *
 * Même cloison que le duel entre comptes de démonstration et comptes réels :
 * une démonstration ne tombe jamais dans la partie de vrais joueurs.
 */
export async function rejoindreDernierePartie(
  arrivant: string,
  mode: ModeDePartie = "classique",
): Promise<RejoindrePartieResult> {
  const db = getDuelDb();
  const motif = `${DEMO_USERNAME_PREFIX}%`;
  const salles = await db
    .select()
    .from(partie)
    .where(
      and(
        eq(partie.status, "waiting"),
        eq(partie.modeDeJeu, mode),
        gt(partie.createdAt, new Date(Date.now() - AGE_MAX_D_UN_SALON_MS)),
        isDemoUsername(arrivant) ? like(partie.hostUsername, motif) : notLike(partie.hostUsername, motif),
      ),
    )
    .orderBy(desc(partie.createdAt))
    .limit(SALONS_REGARDES)
    .all();
  if (salles.length === 0) return { error: "not_found" };
  const inscrits = await db
    .select({ partieId: partieJoueur.partieId, username: partieJoueur.username })
    .from(partieJoueur)
    .where(inArray(partieJoueur.partieId, salles.map((s) => s.id)))
    .all();
  const id = salleOuverte(
    salles.map((s) => ({ id: s.id, joueurs: inscrits.filter((i) => i.partieId === s.id).map((i) => i.username) })),
    arrivant,
    mode,
  );
  // Tous pleins : on le dit, plutôt que « aucun salon ».
  if (!id) return { error: "full" };
  return entrer(db, salles.find((s) => s.id === id), arrivant);
}

/**
 * Une figure changée au salon — celle que l'atelier vient de garder. Seule une
 * figure du catalogue s'écrit (`estFigure`), et les bots qui portaient
 * désormais la même silhouette se rhabillent.
 */
export async function choisirAvatarMulti(partieId: string, username: string, figure: string) {
  if (!estFigure(figure)) return;
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue || lue.partie.status !== "waiting") return;
  await db
    .update(partieJoueur)
    .set({ avatar: figure })
    .where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, username)))
    .run();
  await rhabillerLesBots(db, partieId);
}

/**
 * L'emote qu'un joueur joue en ce moment : un emoji, écrit pour tous.
 *
 * Comme choisirAvatarMulti, on vérifie qu'il fait partie de la salle, et que
 * la partie se joue — pas de geste dans un salon vide. Rien ne l'efface : le
 * sondage ne la renvoie que tant qu'elle est vive (`emoteVive`), puis
 * l'ignore. Et `peutEmettre` décide si un nouveau geste peut déjà partir.
 */
export async function emettreEmoteMulti(partieId: string, username: string, emote: string) {
  if (!emoteParTexte(emote)) return;
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  // Devant une télé, on réagit aussi pendant le projecteur : c'est là qu'on rit.
  const enJeu = lue?.partie.status === "playing" || (lue?.partie.status === "finished" && !!lue.partie.ecranTele);
  if (!lue || !enJeu) return;
  const moi = lue.joueurs.find((j) => j.username === username);
  const maintenant = Date.now();
  if (!moi || moi.abandonne || !peutEmettre(moi, emote, maintenant)) return;
  await db
    .update(partieJoueur)
    .set({ emote, emoteAtMs: maintenant })
    .where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, username)))
    .run();
}

/** Les bots sous la silhouette d'une personne en changent — voir `figuresDesBotsAReprendre`. */
async function rhabillerLesBots(db: DrizzleDb, partieId: string) {
  const joueurs = await joueursDe(db, partieId);
  for (const r of figuresDesBotsAReprendre(joueurs)) {
    await db
      .update(partieJoueur)
      .set({ avatar: r.avatar })
      .where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, r.username)))
      .run();
  }
}

/** L'hôte fait entrer un bot de plus, tant que le salon a de la place. */
export async function ajouterBot(partieId: string, username: string) {
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue || lue.partie.status !== "waiting" || !peutPiloter(lue.partie, lue.joueurs, username)) return;
  const mode = modeDeLaPartie(lue.partie);
  if (lue.joueurs.length >= plafondDe(mode)) return;
  const silhouettes = new Set(lue.joueurs.map((j) => paireDe(figureDe(j.avatar, j.username))));
  const bot = prochainBot(lue.joueurs.map((j) => j.username), bornesDesBots(mode).max, silhouettes);
  if (!bot) return;
  await prendreUnePlace(
    db,
    PLACES,
    partieId,
    bot.username,
    bot.avatar,
    Date.now(),
    plafondDe(mode),
    lue.partie.viesInitiales,
  );
}

/** …et en fait sortir un. Seulement un bot : l'hôte ne met personne dehors. */
export async function retirerBot(partieId: string, username: string, bot: string) {
  if (!estBot(bot)) return;
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue || lue.partie.status !== "waiting" || !peutPiloter(lue.partie, lue.joueurs, username)) return;
  await db
    .delete(partieJoueur)
    .where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, bot)))
    .run();
}

/**
 * L'hôte règle le nombre de bots à table d'un geste, comme à la création : la
 * tuile « Bots » du salon (30 octobre 2026). Ils s'ajoutent un à un, chacun
 * par `prendreUnePlace`, qui ne dépasse jamais le plafond même si quelqu'un
 * rejoint au même instant ; ils partent du dernier arrivé au premier.
 */
export async function reglerLesBots(partieId: string, username: string, cible: number) {
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue || lue.partie.status !== "waiting" || !peutPiloter(lue.partie, lue.joueurs, username)) return;
  const mode = modeDeLaPartie(lue.partie);
  const voulus = borner(cible, bornesDesBots(mode));
  const bots = lue.joueurs.filter((j) => estBot(j.username));
  if (voulus < bots.length) {
    const partants = [...bots].sort((a, b) => b.joinedAtMs - a.joinedAtMs).slice(0, bots.length - voulus);
    await db
      .delete(partieJoueur)
      .where(and(eq(partieJoueur.partieId, partieId), inArray(partieJoueur.username, partants.map((j) => j.username))))
      .run();
    return;
  }
  const presents = lue.joueurs.map((j) => j.username);
  const silhouettes = new Set(lue.joueurs.map((j) => paireDe(figureDe(j.avatar, j.username))));
  const maintenant = Date.now();
  for (let i = bots.length; i < voulus; i++) {
    const bot = prochainBot(presents, bornesDesBots(mode).max, silhouettes);
    if (!bot) return;
    const assis = await prendreUnePlace(db, PLACES, partieId, bot.username, bot.avatar, maintenant + i, plafondDe(mode), lue.partie.viesInitiales);
    if (!assis) return;
    presents.push(bot.username);
    silhouettes.add(paireDe(figureDe(bot.avatar, bot.username)));
  }
}

/** Ce que l'hôte peut retoucher au salon d'une partie rapide ou d'une royale. */
export interface ReglagesDePartie {
  /** Le nombre de questions — sans effet sur une royale, où il ne décide de rien. */
  count?: number;
  timerSeconds?: number;
  /** Les vies de départ — royale seulement. */
  viesInitiales?: number;
  /** Les matières, à la convention de la colonne ; `null` pour toutes. Absent : inchangées. */
  theme?: string | null;
}

/**
 * L'hôte retouche les réglages au salon, avant de lancer.
 *
 * Changer d'avis sur la durée ou le nombre de questions demandait de fermer
 * le salon — donc d'en chasser tout le monde — et d'en recréer un sous un
 * autre code. Mêmes bornes qu'à la création (lib/duel/bornes.ts) : c'est une
 * action serveur, une adresse qu'on peut appeler avec n'importe quoi.
 *
 * Un autre nombre de questions se tire à nouveau, sur la même matière ; les
 * vies d'une royale se redistribuent à toute la table, déjà assise avec
 * celles d'avant — et `viesInitiales` suit, pour qui s'assiéra ensuite.
 * L'écriture ne vaut que pour un salon qui attend encore : un lancement passé
 * entre la lecture et l'écriture garde les réglages avec lesquels il est parti.
 */
export async function modifierReglagesPartie(partieId: string, username: string, reglages: ReglagesDePartie) {
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue || lue.partie.status !== "waiting" || !peutPiloter(lue.partie, lue.joueurs, username)) return;
  const p = lue.partie;
  const royale = modeDeLaPartie(p) === "royale";

  const maj: Partial<typeof partie.$inferInsert> = {
    timerSeconds: borner(reglages.timerSeconds ?? p.timerSeconds, BORNES.chrono),
  };
  const vies = royale ? borner(reglages.viesInitiales ?? p.viesInitiales ?? BORNES.vies.defaut, BORNES.vies) : null;
  if (vies !== null) maj.viesInitiales = vies;
  // Les matières se choisissent au salon depuis que la configuration s'y est
  // fondue (30 octobre 2026) : d'autres matières, d'autres questions.
  const theme = reglages.theme === undefined ? p.theme : themeRecevable(reglages.theme);
  const count = royale ? p.questionIds.length : borner(reglages.count ?? p.questionIds.length, BORNES.questions);
  if (count !== p.questionIds.length || theme !== p.theme) {
    // Qui est déjà assis compte dans la fenêtre de non-répétition, pas l'hôte seul.
    const assis = await db.select({ username: partieJoueur.username }).from(partieJoueur).where(eq(partieJoueur.partieId, p.id)).all();
    const tirage = await tirerPourLaPartie(p.hostUsername, count, p.mode, theme, [], langueDeLaPartie(p), assis.map((j) => j.username));
    if (tirage.questionIds.length === 0) throw new Error("Aucune question disponible pour ce réglage.");
    maj.questionIds = tirage.questionIds;
    maj.theme = tirage.theme;
  }

  const ecrite = await db
    .update(partie)
    .set(maj)
    .where(and(eq(partie.id, partieId), eq(partie.status, "waiting")))
    .run();
  // Les vies de la table seulement si le salon attendait encore : lancée
  // entre-temps, la royale joue avec celles qu'elle avait au départ.
  if (vies !== null && ecrite.rowsAffected > 0) {
    await db.update(partieJoueur).set({ vies }).where(eq(partieJoueur.partieId, partieId)).run();
  }
}

/**
 * L'hôte lance, dès qu'il a quelqu'un en face.
 *
 * Pas de « tous prêts » comme en duel : à huit, attendre le dernier bouton
 * bloque sept personnes pour une. Le départ est daté comme en duel —
 * décompte puis temps de lecture de la première question.
 */
export async function lancerPartie(partieId: string, username: string) {
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue || lue.partie.status !== "waiting" || !peutPiloter(lue.partie, lue.joueurs, username)) return;
  if (joueursActifs(lue.joueurs).length < MULTI_MIN_JOUEURS) return;
  const premiere = lue.partie.questionIds[0];
  const enonce = (await getQuestionsByIds([premiere], langueDeLaPartie(lue.partie))).get(premiere)?.question ?? "";
  await db
    .update(partie)
    .set({
      status: "playing" as const,
      // La royale garde son « 3, 2, 1 » nu : l'annonce et la phrase de la
      // confiance sont celles d'une table de 2 à 8 (Tony, 22/12).
      questionStartedAt: nextWholeSecond(
        Date.now() + (lue.partie.modeDeJeu === "royale" ? DUEL_COUNTDOWN_SECONDS * 1000 : AVANCE_DU_DEPART_MS) + lectureDe(enonce),
      ),
    })
    .where(and(eq(partie.id, partieId), eq(partie.status, "waiting")))
    .run();
}

/**
 * Quitter la partie.
 *
 * Dans le salon, on s'en va simplement — et si c'est l'hôte, le salon ferme :
 * personne d'autre ne pourrait le lancer. En jeu, le joueur est marqué parti
 * et la partie continue sans lui ; elle ne s'arrête que s'il ne reste plus
 * qu'une personne, qui n'aurait plus personne à affronter — ou plus aucun
 * humain : des bots ne jouent pas pour une salle vide.
 */
export async function quitterPartie(partieId: string, username: string) {
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue) return;
  const { partie: p, joueurs } = lue;

  if (p.status === "waiting") {
    if (p.hostUsername === username) {
      await db.update(partie).set({ status: "abandoned" as const }).where(eq(partie.id, partieId)).run();
    } else {
      await db
        .delete(partieJoueur)
        .where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, username)))
        .run();
    }
    return;
  }
  if (p.status !== "playing") return;

  // La télé éteinte, plus personne ne voit la question ni le projecteur : la
  // partie s'arrête plutôt que de continuer à l'aveugle sur les téléphones.
  if (estLaTele(p, username)) {
    await db
      .update(partie)
      .set({ status: "abandoned" as const })
      .where(and(eq(partie.id, partieId), eq(partie.status, "playing")))
      .run();
    return;
  }

  await db
    .update(partieJoueur)
    .set({ abandonne: true })
    .where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, username)))
    .run();
  const restants = joueursActifs(joueurs).filter((u) => u !== username);
  const royale = modeDeLaPartie(p) === "royale";

  /*
   * EN ROYALE, CE SONT LES SURVIVANTS QUI DÉCIDENT, PAS LES PRÉSENTS.
   *
   * `joueursActifs` ne filtre que `abandonne` — et un éliminé de royale reste
   * à table, c'est toute la promesse du mode. Il était donc compté parmi les
   * restants : à trois joueurs dont un éliminé, un départ laissait « deux
   * restants », la porte de `partieSArreteApresDepart` ne s'ouvrait pas, et la
   * partie restait `playing` alors qu'une seule personne tenait debout.
   *
   * Le cas ne se voyait pas à deux, où le départ laisse un restant et ouvre la
   * porte même en comptant mal. Il faut une table de trois pour le démasquer,
   * et c'est ce que fait son test.
   */
  const deboutApres = survivants(joueurs).filter((u) => u !== username);
  const sArrete = royale ? partieSArreteApresDepart(deboutApres, "royale") : partieSArreteApresDepart(restants);

  if (sArrete) {
    // En royale, il reste une personne debout : c'est une victoire, pas une
    // partie qui s'arrête. Le verdict opposé — `abandoned` affiche « Cette
    // partie s'est arrêtée. » au dernier debout. À zéro debout, en revanche,
    // il n'y a personne à couronner et `abandoned` reste juste.
    const finit = royale && deboutApres.length === 1;
    await db
      .update(partie)
      .set(
        finit
          ? {
              status: "finished" as const,
              revealIndex: 0,
              // La même réserve de balayage qu'en fin par élimination
              // (`arbitrerPartie`), et elle n'est pas facultative : une royale
              // que le dernier debout termine passe par la MÊME branche `fin`
              // de `resolution.ts`, qui retranche une constante unique de cette
              // date et ne peut pas distinguer les deux chemins. Corriger là-bas
              // seulement laisserait le client de ce chemin-ci immobile le temps
              // d'un balayage devant une résolution où personne n'a perdu de vie.
              //
              // Ce qu'on balaie ici est ce qui reste debout une fois le départ
              // pris en compte, c'est-à-dire l'`ordre` que `resolution.ts`
              // composera : `finit` n'est vrai qu'à un seul restant, si bien
              // que la réserve vaut au plus une cadence — sous l'arrondi de
              // `nextWholeSecond`, donc invisible et intestable. On l'écrit
              // quand même pour que la date et son ancre restent des inverses
              // exacts.
              // Le passage et la révélation passent avant, comme en fin par
              // élimination : la formule est unique, voir `arbitrerPartie`.
              revealStartedAt: nextWholeSecond(
                Date.now() +
                  PASSAGE_D_ENTREE_MS +
                  dureeDeRevelation(p.currentIndex) +
                  dureeDuBalayage(survivants(joueurs).filter((u) => u !== username).length) +
                  DEPART_DU_REVEAL_MS,
              ),
              // La même troncature qu'en fin par élimination (`arbitrerPartie`),
              // et pour la même raison : sans elle le projecteur fait défiler
              // les questions jamais posées et le classement les note, saignée
              // comprise. Le tampon a élargi le trou — une queue de trois est
              // devenue une queue de vingt-trois, et elle n'est plus jamais
              // vide dès que la marge a joué.
              //
              // `+ 1` bien qu'ici, contrairement à `arbitrerPartie`, la
              // question courante n'ait pas été fermée : elle a quand même été
              // montrée, et des réponses sont déjà en base pour elle. Les
              // retirer du classement punirait qui a répondu avant que l'autre
              // ferme son onglet. Et à un départ sur la toute première
              // question, trancher plus court laisserait une liste vide, donc
              // un projecteur sans une seule diapositive.
              questionIds: p.questionIds.slice(0, p.currentIndex + 1),
            }
          : { status: "abandoned" as const },
      )
      .where(and(eq(partie.id, partieId), eq(partie.status, "playing")))
      .run();
  }
}
