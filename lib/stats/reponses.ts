import { and, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession, partie, partieReponse, soloAnswer, soloSession } from "@/lib/db/schema";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * Les réponses d'une personne, tous modes confondus — la plus récente en tête.
 *
 * Trois sources : la partie à plusieurs, l'entraînement, et le duel — retiré
 * le 4 octobre 2026, dont l'historique reste. « Mes erreurs », la calibration
 * et « Ce que tu retiens » ne lisaient que le duel et l'entraînement, et
 * quarante mauvaises réponses en Multijoueur ou en Battle Royale
 * n'apparaissaient nulle part. Un seul lecteur, pour que le prochain mode ne
 * s'oublie pas trois fois.
 *
 * Ce qui en est écarté, et pourquoi :
 *
 * - **ce que le mode debug a fabriqué ou fait jouer** — les duels fabriqués,
 *   les questions jouées depuis l'onglet Corpus : des essais, pas des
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
  /** La langue de la partie où elle a été donnée — `choice` est un texte de cette langue. */
  langue: string;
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
        // Le duel, retiré avant les traductions, ne s'est joué qu'en français.
        langue: sql<string>`'fr'`,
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
        langue: partie.langue,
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
        langue: soloSession.langue,
      })
      .from(soloAnswer)
      .innerJoin(soloSession, eq(soloSession.id, soloAnswer.soloSessionId))
      // Une proposition touchée sans certitude n'est pas une réponse : on peut
      // encore en changer, et l'Historique la donnait juste ou fausse avant
      // (audit du 1er décembre 2026). Elle paraît une fois la séance finie.
      .where(
        and(
          eq(soloSession.username, username),
          eq(soloSession.debug, false),
          or(isNotNull(soloAnswer.confidence), isNotNull(soloSession.finishedAt)),
        ),
      )
      .orderBy(desc(soloAnswer.id))
      .all(),
  ]);
  return [...enDuel, ...enPartie, ...enSolo]
    .map((r) => ({ ...r, confidence: (r.confidence as Confidence | null) ?? null }))
    .sort((a, b) => b.quand.getTime() - a.quand.getTime());
}
