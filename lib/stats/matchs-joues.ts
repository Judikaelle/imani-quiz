import { and, desc, eq } from "drizzle-orm";
import { partieMatch, partieMatchJoueur } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { lirePartieMatch } from "@/lib/multi/match";
import type { MatchJoue } from "@/lib/stats/historique";

/**
 * Les matchs de Playoffs qu'une personne a terminés, et leur issue — pour
 * l'onglet Parties de l'Historique (lib/stats/historique.ts).
 *
 * Ils n'étaient nulle part : les manches sont écartées des parties jouées
 * (parties-jouees.ts), puisqu'elles appartiennent à un match, et le match
 * lui-même n'était pas lu. Son issue se recalcule par `lirePartieMatch`, celle
 * de la salle : un match a une seule façon d'être gagné. Les matchs se lisent
 * en parallèle, ses manches déjà notées venant du cache de la salle.
 */
export async function lireMatchsJoues(username: string): Promise<MatchJoue[]> {
  const db = getDuelDb();
  const finis = await db
    .select({ id: partieMatch.id, quand: partieMatch.createdAt })
    .from(partieMatch)
    .innerJoin(partieMatchJoueur, and(eq(partieMatchJoueur.matchId, partieMatch.id), eq(partieMatchJoueur.username, username)))
    .where(eq(partieMatch.status, "finished"))
    .orderBy(desc(partieMatch.createdAt))
    .all();
  const etats = await Promise.all(finis.map(({ id }) => lirePartieMatch(id)));
  return finis.flatMap(({ id, quand }, i): MatchJoue[] => {
    const e = etats[i];
    if (!e?.matchWinner) return [];
    return [
      {
        id,
        quand,
        maxRounds: e.maxRounds,
        joueurs: e.joueurs.map((j) => j.username),
        wins: e.wins,
        vainqueurs: e.matchWinner,
        // Les manches jouées seulement : une manche jamais créée n'a pas de matière.
        themes: e.rounds.filter((r) => r.partieId !== null).map((r) => r.theme),
      },
    ];
  });
}
