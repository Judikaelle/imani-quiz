import { and, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { type AutocollantGagne, autocollantsDeLaPartie } from "@/lib/album/catalogue";
import { recapDePartie } from "@/lib/multi/etat";

/**
 * Les autocollants qu'une personne a reçus, de toutes ses parties — voir
 * lib/album/catalogue.ts.
 *
 * Les parties finies du Multijoueur, manches de Playoffs comprises : la royale
 * n'a pas de projecteur, donc pas d'autocollants. Chacune est rejouée comme
 * l'écran de fin la rejoue — la même table, dans le même ordre, les mêmes
 * partis, le même récapitulatif (`recapDePartie`) —, en trois lectures pour
 * toutes : les tables, les réponses, les questions.
 *
 * Mémoïsé par requête : l'onglet Album et le bandeau de fin de partie le
 * demandent dans le même rendu.
 */
export const lireAutocollantsGagnes = cache(async (username: string): Promise<AutocollantGagne[]> => {
  const db = getDuelDb();
  const parties = (
    await db
      .select({ p: partie })
      .from(partie)
      .innerJoin(partieJoueur, and(eq(partieJoueur.partieId, partie.id), eq(partieJoueur.username, username)))
      .where(eq(partie.status, "finished"))
      .all()
  )
    .map(({ p }) => p)
    .filter((p) => p.modeDeJeu !== "royale");
  if (parties.length === 0) return [];
  const ids = parties.map((p) => p.id);

  const [joueurs, reponses, byId] = await Promise.all([
    // L'ordre de la table, celui de joueursDe : le projecteur départage dans cet ordre.
    db.select().from(partieJoueur).where(inArray(partieJoueur.partieId, ids)).orderBy(partieJoueur.joinedAtMs, partieJoueur.id).all(),
    db.select().from(partieReponse).where(inArray(partieReponse.partieId, ids)).all(),
    getQuestionsByIds([...new Set(parties.flatMap((p) => p.questionIds))]),
  ]);

  return parties.flatMap((p) => {
    const table = joueurs.filter((j) => j.partieId === p.id);
    const usernames = table.map((j) => j.username);
    const partis = table.filter((j) => j.abandonne).map((j) => j.username);
    const { recap } = recapDePartie(
      p,
      usernames,
      reponses.filter((r) => r.partieId === p.id),
      byId,
    );
    return autocollantsDeLaPartie(recap, usernames, partis, username).map((g) => ({
      ...g,
      partieId: p.id,
      quand: p.createdAt.getTime(),
      theme: p.theme,
    }));
  });
});
