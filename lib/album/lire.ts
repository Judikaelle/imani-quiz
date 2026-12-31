import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import { cache } from "react";
import { albumPartie, autocollantGagne, partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { type DrizzleDb, getDuelDb } from "@/lib/duel/db";
import { getQuestionsEnLangues } from "@/lib/duel/question-pool";
import { langueDeLaPartie } from "@/lib/i18n/langues";
import { type AutocollantGagne, autocollantsDeLaPartie } from "@/lib/album/catalogue";
import { recapDePartie } from "@/lib/multi/etat";

/**
 * Les autocollants qu'une personne a reçus, de toutes ses parties — voir
 * lib/album/catalogue.ts.
 *
 * Ils s'enregistrent depuis le 31 octobre 2026 (`autocollant_gagne`) : chaque
 * partie ne se rejoue qu'une fois, et l'album se lit d'une requête. Avant, il
 * rejouait toute l'histoire à chaque ouverture — et chaque partie de plus la
 * rallongeait.
 *
 * PLUS RIEN NE L'APPELLE depuis le 31 décembre 2026 (demande de Pierre) : sans
 * compte, un album ne servait à rien, et le bandeau de fin de partie, l'onglet
 * Album et leurs écrans sont partis. Ce calcul et ses tables restent pour le
 * jour des comptes : il rattrapera de lui-même toutes les parties jouées d'ici là.
 *
 * Mémoïsé par requête : l'onglet Album et le bandeau de fin de partie le
 * demandent dans le même rendu.
 */
export const lireAutocollantsGagnes = cache(async (username: string): Promise<AutocollantGagne[]> => {
  const db = getDuelDb();
  await compterLesPartiesNouvelles(db, username);
  const lignes = await db
    .select()
    .from(autocollantGagne)
    .where(eq(autocollantGagne.username, username))
    .orderBy(autocollantGagne.quandMs, autocollantGagne.partieId, autocollantGagne.rang)
    .all();
  return lignes.map((l) => ({ titre: l.titre, rarete: l.rarete, partieId: l.partieId, questionId: l.questionId, quand: l.quandMs, theme: l.theme }));
});

/** Assez petit pour rester loin de la limite de variables de SQLite : huit colonnes par ligne. */
const PAR_LOT = 500;

const enLots = <T,>(l: T[]) => Array.from({ length: Math.ceil(l.length / PAR_LOT) }, (_, i) => l.slice(i * PAR_LOT, (i + 1) * PAR_LOT));

/**
 * Rejoue les parties finies que l'album de cette personne n'a pas encore
 * comptées, et les enregistre.
 *
 * Les parties finies du Multijoueur, manches de Playoffs comprises : la royale
 * n'a pas de projecteur, donc pas d'autocollants. Chacune est rejouée comme
 * l'écran de fin la rejoue — la même table, dans le même ordre, les mêmes
 * partis, le même récapitulatif (`recapDePartie`) —, en trois lectures pour
 * toutes : les tables, les réponses, les questions.
 *
 * La première ouverture de l'album rattrape donc toute l'histoire ; ensuite,
 * c'est l'écran de fin qui compte la partie qu'on vient de jouer.
 *
 * Deux lectures qui se croisent rejouent la même partie et écrivent les mêmes
 * lignes : les index uniques en gardent une, sans erreur. La marque et les
 * autocollants partent dans le même lot — une partie marquée a toujours les
 * siens.
 */
async function compterLesPartiesNouvelles(db: DrizzleDb, username: string): Promise<void> {
  const parties = (
    await db
      .select({ p: partie })
      .from(partie)
      .innerJoin(partieJoueur, and(eq(partieJoueur.partieId, partie.id), eq(partieJoueur.username, username)))
      .leftJoin(albumPartie, and(eq(albumPartie.partieId, partie.id), eq(albumPartie.username, username)))
      .where(and(eq(partie.status, "finished"), ne(partie.modeDeJeu, "royale"), isNull(albumPartie.id)))
      .all()
  ).map(({ p }) => p);
  if (parties.length === 0) return;
  const ids = parties.map((p) => p.id);

  const [joueurs, reponses, byId] = await Promise.all([
    // L'ordre de la table, celui de joueursDe : le projecteur départage dans cet ordre.
    db.select().from(partieJoueur).where(inArray(partieJoueur.partieId, ids)).orderBy(partieJoueur.joinedAtMs, partieJoueur.id).all(),
    db.select().from(partieReponse).where(inArray(partieReponse.partieId, ids)).all(),
    // Chaque partie dans sa langue : le barème relit les énoncés.
    getQuestionsEnLangues(new Map(parties.flatMap((p) => p.questionIds.map((id) => [id, langueDeLaPartie(p)] as const)))),
  ]);

  const gagnes = parties.flatMap((p) => {
    const table = joueurs.filter((j) => j.partieId === p.id);
    const usernames = table.map((j) => j.username);
    const partis = table.filter((j) => j.abandonne).map((j) => j.username);
    const { recap } = recapDePartie(
      p,
      usernames,
      reponses.filter((r) => r.partieId === p.id),
      byId,
    );
    return autocollantsDeLaPartie(recap, usernames, partis, username).map((g, rang) => ({
      username,
      partieId: p.id,
      rang,
      questionId: g.questionId,
      titre: g.titre,
      rarete: g.rarete,
      theme: p.theme,
      quandMs: p.createdAt.getTime(),
    }));
  });

  const [premier, ...suite] = enLots(ids.map((partieId) => ({ username, partieId })));
  await db.batch([
    db.insert(albumPartie).values(premier).onConflictDoNothing(),
    ...suite.map((lot) => db.insert(albumPartie).values(lot).onConflictDoNothing()),
    ...enLots(gagnes).map((lot) => db.insert(autocollantGagne).values(lot).onConflictDoNothing()),
  ]);
}
