import { and, desc, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession, partie, partieReponse, soloAnswer, soloSession } from "@/lib/db/schema";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * Les réponses d'une personne, tous modes confondus — la plus récente en tête.
 *
 * Il y a deux moteurs de partie, le duel et la partie à plusieurs, plus
 * l'entraînement. « Mes erreurs », la calibration et « Ce que tu retiens »
 * ne lisaient que le premier et le troisième : le duel est sorti du menu, et
 * quarante mauvaises réponses en Multijoueur ou en Battle Royale
 * n'apparaissaient nulle part. Un seul lecteur, pour que le prochain mode ne
 * s'oublie pas trois fois.
 *
 * Ce qui en est écarté, et pourquoi :
 *
 * - **les parties fabriquées par le mode debug** (duel) : des essais, pas des
 *   souvenirs ;
 * - **les parties à plusieurs pas encore finies** : le verdict d'une réponse
 *   n'y est montré qu'au projecteur, et « Mes erreurs » ouvert dans un autre
 *   onglet l'aurait donné pendant le jeu.
 *
 * L'ordre : chaque source arrive triée par sa clé auto-incrémentée — à la
 * seconde près, la date ne départage rien —, et la fusion, stable, se fait
 * sur la date. Deux réponses de deux modes dans la même seconde
 * supposeraient de jouer deux parties à la fois.
 */
export interface ReponseDonnee {
  questionId: string;
  correct: boolean;
  choice: string | null;
  confidence: Confidence | null;
  quand: Date;
}

export async function reponsesDe(db: DrizzleDb, username: string): Promise<ReponseDonnee[]> {
  const [enDuel, enPartie, enSolo] = await Promise.all([
    db
      .select({
        questionId: duelAnswer.questionId,
        correct: duelAnswer.correct,
        choice: duelAnswer.choice,
        confidence: duelAnswer.confidence,
        quand: duelAnswer.createdAt,
      })
      .from(duelAnswer)
      .innerJoin(duelSession, eq(duelSession.id, duelAnswer.duelSessionId))
      .where(and(eq(duelAnswer.username, username), eq(duelSession.debug, false)))
      .orderBy(desc(duelAnswer.id))
      .all(),
    db
      .select({
        questionId: partieReponse.questionId,
        correct: partieReponse.correct,
        choice: partieReponse.choice,
        confidence: partieReponse.confidence,
        quand: partieReponse.createdAt,
      })
      .from(partieReponse)
      .innerJoin(partie, eq(partie.id, partieReponse.partieId))
      .where(and(eq(partieReponse.username, username), eq(partie.status, "finished")))
      .orderBy(desc(partieReponse.id))
      .all(),
    // La table des réponses d'entraînement ne porte pas le nom du joueur —
    // il est sur la séance — d'où la jointure.
    db
      .select({
        questionId: soloAnswer.questionId,
        correct: soloAnswer.correct,
        choice: soloAnswer.choice,
        confidence: soloAnswer.confidence,
        quand: soloAnswer.createdAt,
      })
      .from(soloAnswer)
      .innerJoin(soloSession, eq(soloSession.id, soloAnswer.soloSessionId))
      .where(eq(soloSession.username, username))
      .orderBy(desc(soloAnswer.id))
      .all(),
  ]);
  return [...enDuel, ...enPartie, ...enSolo]
    .map((r) => ({ ...r, confidence: (r.confidence as Confidence | null) ?? null }))
    .sort((a, b) => b.quand.getTime() - a.quand.getTime());
}
