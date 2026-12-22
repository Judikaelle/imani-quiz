import { eq } from "drizzle-orm";
import { partie, partieMatch } from "@/lib/db/schema";
import { codeNormalise } from "@/lib/duel/entree";
import { getDuelDb } from "@/lib/duel/db";
import { rejoindrePartieMatch, type RejoindrePartieMatchResult } from "@/lib/multi/match";
import { rejoindrePartie, type RejoindrePartieResult } from "@/lib/multi/salle";

/**
 * Rejoindre une table par son code, quel que soit son mode — et savoir où
 * aller ensuite.
 *
 * Chaque écran ne cherchait que dans sa table : la partie rapide et la royale
 * partagent `partie`, et se trouvaient l'une l'autre, mais les Playoffs vivent
 * dans `partie_match`. Le code d'un match tapé depuis la royale répondait
 * « introuvable », et depuis le Multijoueur il fallait d'abord passer le
 * format sur BO3 — Pierre, le 30 octobre 2026. Le code cherche désormais dans
 * les deux, et la réponse dit l'écran à ouvrir.
 *
 * Sans code, rien ne change : chaque écran assied dans le dernier salon de
 * SON mode (rejoindreDernierePartie, rejoindreDernierPartieMatch).
 */
export type Rejoint = { ou: string } | { error: "not_found" | "full" | "en-cours" };

interface TableTrouvee {
  status: string;
  createdAt: Date;
}

/**
 * Les deux tables tirent leurs codes chacune de son côté : un même code peut
 * exister dans l'une et dans l'autre. Celle qui attend encore l'emporte —
 * c'est elle qu'on vient rejoindre —, puis la plus récente.
 */
export function tableDuCode(salle: TableTrouvee | undefined, match: TableTrouvee | undefined): "partie" | "match" | null {
  if (!salle) return match ? "match" : null;
  if (!match) return "partie";
  const salleAttend = salle.status === "waiting";
  const matchAttend = match.status === "waiting";
  if (salleAttend !== matchAttend) return matchAttend ? "match" : "partie";
  return match.createdAt.getTime() > salle.createdAt.getTime() ? "match" : "partie";
}

/** L'écran d'une partie rejointe : la royale a le sien. */
export function versLaPartie(r: RejoindrePartieResult, mode: "multi" | "royale"): Rejoint {
  return "error" in r ? r : { ou: `/${mode}/${r.id}` };
}

export function versLeMatch(r: RejoindrePartieMatchResult): Rejoint {
  return "error" in r ? r : { ou: `/multi/match/${r.id}` };
}

export async function rejoindreAuCode(code: string, arrivant: string): Promise<Rejoint> {
  const db = getDuelDb();
  const propre = codeNormalise(code);
  const [salle, match] = await Promise.all([
    db.select({ status: partie.status, createdAt: partie.createdAt, modeDeJeu: partie.modeDeJeu }).from(partie).where(eq(partie.code, propre)).get(),
    db.select({ status: partieMatch.status, createdAt: partieMatch.createdAt }).from(partieMatch).where(eq(partieMatch.code, propre)).get(),
  ]);
  const table = tableDuCode(salle, match);
  if (table === "match") return versLeMatch(await rejoindrePartieMatch(code, arrivant));
  if (table === "partie") return versLaPartie(await rejoindrePartie(code, arrivant), salle?.modeDeJeu === "royale" ? "royale" : "multi");
  return { error: "not_found" };
}
