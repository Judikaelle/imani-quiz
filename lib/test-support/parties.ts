import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieMatch, partieMatchJoueur, partieReponse } from "@/lib/db/schema";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * Une partie à plusieurs écrite telle que le jeu la laisse en base.
 *
 * Pour ce qui lit l'historique — Mes erreurs, la calibration, les
 * statistiques, ce qui part chez Hyphe : ces lecteurs lisent une partie, ils
 * ne la jouent pas, et la jouer pour de vrai (lib/multi/salle-jeu.test.ts
 * s'en charge) les ferait dépendre du tirage et de l'arbitre. Les duels
 * tenaient ce rôle, montés de bout en bout, jusqu'à leur retrait le 4 octobre
 * 2026.
 *
 * Une réponse juste est « A », une fausse « B » : c'est la convention du
 * corpus que sème seedThemes.
 */
export interface ReponsePosee {
  username: string;
  questionId: string;
  correct: boolean;
  confidence?: Confidence;
}

let n = 0;

export async function poserPartie(
  db: DrizzleDb,
  options: {
    joueurs: { username: string; vies?: number; elimineAuTour?: number | null }[];
    questionIds: string[];
    reponses: ReponsePosee[];
    status?: "finished" | "playing";
    mode?: "classique" | "royale";
    theme?: string | null;
    /** Une manche de match de Playoffs. */
    manche?: { matchId: string; round: number };
  },
): Promise<string> {
  n++;
  const id = `partie-posee-${n}`;
  await db
    .insert(partie)
    .values({
      id,
      code: `P${String(n).padStart(4, "0")}`,
      hostUsername: options.joueurs[0].username,
      questionIds: options.questionIds,
      status: options.status ?? "finished",
      modeDeJeu: options.mode ?? "classique",
      theme: options.theme ?? null,
      matchId: options.manche?.matchId ?? null,
      matchRound: options.manche?.round ?? null,
    })
    .run();
  await db
    .insert(partieJoueur)
    .values(
      options.joueurs.map((j, i) => ({
        partieId: id,
        username: j.username,
        joinedAtMs: i,
        vies: j.vies ?? 3,
        elimineAuTour: j.elimineAuTour ?? null,
      })),
    )
    .run();
  if (options.reponses.length) {
    await db
      .insert(partieReponse)
      .values(
        options.reponses.map((r, i) => ({
          partieId: id,
          username: r.username,
          questionId: r.questionId,
          correct: r.correct,
          choice: r.correct ? "A" : "B",
          confidence: r.confidence ?? "medium",
          answeredAtMs: 1_000 + i,
          stakedAtMs: 1_500 + i,
        })),
      )
      .run();
  }
  return id;
}

/**
 * Un match de Playoffs terminé. Chaque manche est une partie posée à une
 * question, que seul `gagnant` trouve : il la gagne, et le match se compte
 * comme le jeu le compte (lib/multi/match.ts, `lirePartieMatch`).
 */
export async function poserMatch(
  db: DrizzleDb,
  options: { joueurs: string[]; manches: { gagnant: string; questionId: string }[]; maxRounds?: number; theme?: string | null },
): Promise<string> {
  n++;
  const id = `match-pose-${n}`;
  const theme = options.theme ?? null;
  await db
    .insert(partieMatch)
    .values({
      id,
      code: `M${String(n).padStart(4, "0")}`,
      hostUsername: options.joueurs[0],
      maxRounds: options.maxRounds ?? 3,
      themes: Array.from({ length: options.maxRounds ?? 3 }, () => theme),
      status: "finished",
    })
    .run();
  await db
    .insert(partieMatchJoueur)
    .values(options.joueurs.map((username, i) => ({ matchId: id, username, joinedAtMs: i })))
    .run();
  for (const [i, m] of options.manches.entries()) {
    await poserPartie(db, {
      joueurs: options.joueurs.map((username) => ({ username })),
      questionIds: [m.questionId],
      reponses: options.joueurs.map((username) => ({ username, questionId: m.questionId, correct: username === m.gagnant })),
      theme,
      manche: { matchId: id, round: i + 1 },
    });
  }
  return id;
}
