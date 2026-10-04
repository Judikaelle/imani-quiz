import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { and, desc, eq, gt, or, sql, type SQL } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession, partie, partieReponse, tentative } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";

/**
 * Les requêtes chaudes passent par un index, et ce test lit le plan de SQLite
 * pour le vérifier.
 *
 * Aucun n'existait pour elles. Les réponses du tour se cherchaient dans TOUTES
 * les réponses de la partie : l'index unique (partie, joueur, question) range
 * le joueur entre les deux, et sans ANALYZE SQLite ne saute pas par-dessus. Le
 * budget de la royale comptait cent trois lignes par relevé ; à la vingtième
 * question d'une table de cinquante, c'était sept cent cinquante, et le coût
 * d'une partie croissait avec le carré de sa longueur. Les créations de
 * parties lisaient toute la table pour en garder quarante ; « Rejoindre » sans
 * code la triait entière ; Statistiques et Mes erreurs balayaient les tables
 * du duel à chaque visite.
 *
 * Chaque requête est écrite ici dans la forme qu'a le code — une requête qui
 * changerait de forme sans changer d'index échapperait au test, et c'est sa
 * limite.
 */
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

/** Le plan de SQLite pour cette requête, en une ligne. */
async function plan(requete: { toSQL(): { sql: string; params: unknown[] } }): Promise<string> {
  const { sql: texte, params } = requete.toSQL();
  const lignes = await db.all<{ detail: string }>(sql.raw(`explain query plan ${remplir(texte, params)}`));
  return lignes.map((l) => l.detail).join(" | ");
}

/** EXPLAIN ne prend pas de paramètres liés : on les écrit en clair. */
function remplir(texte: string, params: unknown[]): string {
  let i = 0;
  return texte.replace(/\?/g, () => {
    const v = params[i++];
    return typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
  });
}

const parJoueur = (u: string): SQL => or(eq(duelSession.hostUsername, u), eq(duelSession.guestUsername, u))!;

describe("les requêtes chaudes", () => {
  it("les réponses d'un tour se lisent par (partie, question)", async () => {
    // resolution.ts, etat.ts, jeu.ts : une fois par joueur et par charnière.
    const p = await plan(
      db
        .select()
        .from(partieReponse)
        .where(and(eq(partieReponse.partieId, "p"), eq(partieReponse.questionId, "q"))),
    );
    assert.match(p, /USING INDEX partie_reponse_question \(partie_id=\? AND question_id=\?\)/, p);
  });

  it("le tirage lit les dernières parties sans trier la table", async () => {
    // lib/duel/question-pool.ts, à chaque création de partie et de séance.
    const p1 = await plan(db.select({ q: partie.questionIds }).from(partie).orderBy(desc(partie.createdAt)).limit(40));
    assert.match(p1, /USING INDEX partie_recente/, p1);
    assert.doesNotMatch(p1, /TEMP B-TREE/, p1);
    const p2 = await plan(
      db
        .select({ q: duelSession.questionIds })
        .from(duelSession)
        .where(eq(duelSession.debug, false))
        .orderBy(desc(duelSession.createdAt))
        .limit(40),
    );
    assert.match(p2, /USING INDEX duel_session_recente/, p2);
    assert.doesNotMatch(p2, /TEMP B-TREE/, p2);
  });

  it("« Rejoindre » sans code trouve le salon ouvert par un index", async () => {
    // lib/multi/salle.ts, rejoindreDernierePartie.
    const p = await plan(
      db
        .select()
        .from(partie)
        .where(and(eq(partie.status, "waiting"), eq(partie.modeDeJeu, "classique"), gt(partie.createdAt, new Date(0))))
        .orderBy(desc(partie.createdAt)),
    );
    assert.match(p, /USING INDEX partie_salon_ouvert \(status=\? AND mode_de_jeu=\? AND created_at>\?\)/, p);
  });

  it("les réponses d'une personne au duel se lisent par son nom", async () => {
    // Mes erreurs, la calibration, ce qu'on retient.
    const p = await plan(db.select().from(duelAnswer).where(eq(duelAnswer.username, "pierre")));
    assert.match(p, /USING INDEX duel_answer_joueur \(username=\?\)/, p);
  });

  it("les duels d'une personne se lisent par ses deux places", async () => {
    // Statistiques et l'historique : hôte OU invité.
    const p = await plan(db.select().from(duelSession).where(parJoueur("pierre")));
    assert.match(p, /duel_session_hote/, p);
    assert.match(p, /duel_session_invite/, p);
  });

  it("les tentatives récentes d'une clé se comptent sur l'index", async () => {
    const p = await plan(
      db
        .select({ n: sql<number>`count(*)` })
        .from(tentative)
        .where(and(eq(tentative.cle, "connexion:ip:1.2.3.4"), gt(tentative.quandMs, 0))),
    );
    assert.match(p, /USING COVERING INDEX tentative_cle_quand \(cle=\? AND quand_ms>\?\)/, p);
  });
});
