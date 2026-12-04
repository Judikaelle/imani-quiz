import { BORNES, borner } from "@/lib/duel/bornes";
import { MATCH_ROUND_COUNTS } from "@/lib/duel/match-format";
import { getDuelDb } from "@/lib/duel/db";
import { langueDeLaPartie } from "@/lib/i18n/langues";
import { estBot } from "@/lib/multi/bots";
import { creerPartieMatch, matchPourJoueur, modifierReglagesMatch, quitterPartieMatch } from "@/lib/multi/match";
import { creerPartie, partiePourJoueur, quitterPartie } from "@/lib/multi/salle";

/**
 * Passer d'une partie rapide à des Playoffs, ou l'inverse, depuis le salon.
 *
 * La configuration et le salon ne font plus qu'un écran (Pierre, le
 * 30 octobre 2026) : le format s'y règle comme le reste. Mais une partie
 * rapide vit dans `partie`, un match dans `partie_match` — on ne change pas
 * l'une en l'autre, on ouvre l'autre salon avec les mêmes réglages et les
 * mêmes bots, et on ferme le premier. Le code change avec lui.
 *
 * Seulement tant que l'hôte est seul avec ses bots : quelqu'un d'assis aurait
 * vu son salon fermer sous lui. Entre deux formats de Playoffs, rien ne
 * change de table : c'est un réglage du match.
 */
export type FormatDuSalon = "rapide" | number;

export type Changement = { ou: string } | { refus: string };

/** Les refus sont des codes : l'écran les met en phrase, dans sa langue (components/multi/multi-play.tsx). */
const REFUS_ASSIS = "deja-rejoint";

/** Personne d'autre que l'hôte et ses bots : le salon peut encore changer de table. */
export function seulAvecSesBots(joueurs: readonly { username: string }[], hote: string): boolean {
  return joueurs.every((j) => j.username === hote || estBot(j.username));
}

/** La matière d'une partie rapide tirée d'un programme de manches : la même partout, sinon toutes. */
export function themeDuProgramme(themes: readonly (string | null)[]): string | null {
  const distincts = [...new Set(themes)];
  return distincts.length === 1 ? distincts[0] : null;
}

/**
 * Ce que l'écran peut envoyer, et rien d'autre. L'action serveur s'appelle à
 * la main : un genre inconnu ouvrait des Playoffs sans passer le quota, et un
 * nombre de manches géant construisait un programme d'autant de manches avant
 * tout bornage (audit du 1er décembre 2026).
 */
export function changementRecevable(depuis: unknown, format: unknown): depuis is { genre: "partie" | "match"; id: string } {
  if (!depuis || typeof depuis !== "object") return false;
  const { genre, id } = depuis as { genre?: unknown; id?: unknown };
  if ((genre !== "partie" && genre !== "match") || typeof id !== "string") return false;
  return format === "rapide" || MATCH_ROUND_COUNTS.includes(format as number);
}

export async function changerDeFormat(
  depuis: { genre: "partie" | "match"; id: string },
  username: string,
  format: FormatDuSalon,
): Promise<Changement> {
  if (!changementRecevable(depuis, format)) return { refus: "salon-ferme" };
  const db = getDuelDb();

  if (depuis.genre === "match") {
    const lu = await matchPourJoueur(db, depuis.id, username);
    if (!lu || lu.match.status !== "waiting" || lu.match.hostUsername !== username) return { refus: "salon-ferme" };
    if (format !== "rapide") {
      await modifierReglagesMatch(depuis.id, username, { maxRounds: format });
      return { ou: `/multi/match/${depuis.id}` };
    }
    if (!seulAvecSesBots(lu.joueurs, username)) return { refus: REFUS_ASSIS };
    const { id } = await creerPartie(username, {
      count: borner(lu.match.roundQuestions, BORNES.questions),
      timerSeconds: lu.match.timerSeconds,
      theme: themeDuProgramme(lu.match.themes),
      bots: lu.joueurs.filter((j) => estBot(j.username)).length,
    }, langueDeLaPartie(lu.match));
    await quitterPartieMatch(depuis.id, username);
    return { ou: `/multi/${id}` };
  }

  const lue = await partiePourJoueur(db, depuis.id, username);
  if (!lue || lue.partie.status !== "waiting" || lue.partie.hostUsername !== username) return { refus: "salon-ferme" };
  if (format === "rapide") return { ou: `/multi/${depuis.id}` };
  if (!seulAvecSesBots(lue.joueurs, username)) return { refus: REFUS_ASSIS };
  const theme = lue.partie.theme;
  const { id } = await creerPartieMatch(username, {
    maxRounds: format,
    roundQuestions: borner(lue.partie.questionIds.length, BORNES.questionsParManche),
    timerSeconds: lue.partie.timerSeconds,
    themeMode: theme ? "manual" : "all",
    themes: theme ? Array.from({ length: format }, () => theme) : undefined,
    bots: lue.joueurs.filter((j) => estBot(j.username)).length,
  }, langueDeLaPartie(lue.partie));
  await quitterPartie(depuis.id, username);
  return { ou: `/multi/match/${id}` };
}
