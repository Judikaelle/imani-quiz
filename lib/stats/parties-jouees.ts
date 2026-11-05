import { and, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { type DuelPlayerSummary, questionTimerSeconds } from "@/lib/duel/scoring";
import { classementRoyale, type RangDeRoyale, vainqueursRoyale } from "@/lib/multi/royale";
import { classer, type LigneDeClassement, scorePartie } from "@/lib/multi/scoring";

/**
 * Les parties à plusieurs qu'une personne a terminées, notées.
 *
 * Un seul chargement pour la page Statistiques, qui en tire deux choses : le
 * rendement par question (le barème de la partie classique est celui du duel)
 * et les victoires. Mémoïsé par requête : les deux lecteurs le demandent dans
 * le même rendu.
 *
 * Les manches de Playoffs y sont, marquées `manche` : le rendement les compte
 * — elles se jouent au même barème —, mais pas le palmarès ni l'historique,
 * où elles appartiennent à leur match (lib/stats/resultats.ts). Elles en
 * étaient écartées toutes, et le rendement taisait les Playoffs jusqu'au
 * 30 octobre 2026.
 */
export type PartieJouee =
  | {
      genre: "partie";
      id: string;
      quand: Date;
      theme: string | null;
      /** Une manche de Playoffs : elle compte au rendement, pas comme une partie. */
      manche: boolean;
      questionIds: string[];
      joueurs: number;
      /** Le barème de cette personne, question par question. */
      mien: DuelPlayerSummary;
      classement: LigneDeClassement[];
    }
  | {
      genre: "royale";
      id: string;
      quand: Date;
      theme: string | null;
      joueurs: number;
      classement: RangDeRoyale[];
      vainqueurs: string[];
    };

export const lirePartiesJouees = cache(async (username: string): Promise<PartieJouee[]> => {
  const db = getDuelDb();
  const parties = await db
    .select({ p: partie })
    .from(partie)
    .innerJoin(partieJoueur, and(eq(partieJoueur.partieId, partie.id), eq(partieJoueur.username, username)))
    .where(eq(partie.status, "finished"))
    .orderBy(desc(partie.createdAt))
    .all();
  if (parties.length === 0) return [];
  const ids = parties.map(({ p }) => p.id);

  const joueurs = await db.select().from(partieJoueur).where(inArray(partieJoueur.partieId, ids)).all();
  const classiques = parties.filter(({ p }) => p.modeDeJeu !== "royale").map(({ p }) => p.id);
  const reponses = classiques.length
    ? await db.select().from(partieReponse).where(inArray(partieReponse.partieId, classiques)).all()
    : [];
  const byId = await getQuestionsByIds([
    ...new Set(parties.filter(({ p }) => p.modeDeJeu !== "royale").flatMap(({ p }) => p.questionIds)),
  ]);

  return parties.flatMap(({ p }): PartieJouee[] => {
    const assis = joueurs.filter((j) => j.partieId === p.id);
    if (p.modeDeJeu === "royale") {
      const elimineAuTour = new Map(assis.flatMap((j) => (j.elimineAuTour === null ? [] : [[j.username, j.elimineAuTour] as const])));
      return [
        {
          genre: "royale",
          id: p.id,
          quand: p.createdAt,
          theme: p.theme,
          joueurs: assis.length,
          classement: classementRoyale(assis, elimineAuTour),
          vainqueurs: vainqueursRoyale(assis, elimineAuTour),
        },
      ];
    }
    const scores = scorePartie(
      p.questionIds,
      assis.map((j) => j.username),
      reponses.filter((r) => r.partieId === p.id),
      (qid) => questionTimerSeconds(byId.get(qid) ?? null, p) * 1000,
    );
    const mien = scores.get(username);
    if (!mien) return [];
    return [
      {
        genre: "partie",
        id: p.id,
        quand: p.createdAt,
        theme: p.theme,
        manche: p.matchId !== null,
        questionIds: p.questionIds,
        joueurs: assis.length,
        mien,
        classement: classer(scores),
      },
    ];
  });
});
