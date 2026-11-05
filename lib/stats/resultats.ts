import { matiereDe } from "@/lib/duel/bilan";
import { listDuelHistory } from "@/lib/duel/history";
import { issueParmi, resultatDeMatch } from "@/lib/stats/historique";
import { lireMatchsJoues } from "@/lib/stats/matchs-joues";
import { lirePartiesJouees, type PartieJouee } from "@/lib/stats/parties-jouees";

/**
 * Les parties terminées d'une personne, tous modes, et ce qu'elles ont donné.
 *
 * La page Statistiques ne comptait que les duels : le duel est sorti du menu,
 * et dix parties de Multijoueur plus trois Battle Royale y donnaient « Aucun
 * duel terminé pour l'instant ». Une partie à plusieurs se gagne au premier
 * rang, une royale en restant debout ; à plusieurs au premier rang, c'est un
 * nul — on n'a battu personne de ceux qui le partagent.
 */
export type Issue = "victoire" | "defaite" | "nul";

export interface Resultat {
  id: string;
  genre: "duel" | "partie" | "royale" | "playoffs";
  quand: Date;
  theme: string | null;
  issue: Issue;
  /** À gauche de la ligne d'historique : contre qui, ou à combien. */
  contre: string;
  /** À droite : le score du duel, ou le rang. */
  bilan: string;
  /**
   * L'écran de la partie, ou null pour un duel : retiré le 4 octobre 2026, il
   * reste compté ici, mais son écran n'existe plus.
   */
  lien: string | null;
}

/** « 1er », « 2e » : le rang comme il se dit. */
export function rangLisible(rang: number): string {
  return rang === 1 ? "1er" : `${rang}e`;
}

/** L'issue d'un rang partagé entre `aEgalite` personnes. */
export function issueDuRang(rang: number, aEgalite: number): Issue {
  if (rang !== 1) return "defaite";
  return aEgalite > 1 ? "nul" : "victoire";
}

export function resultatDePartie(p: PartieJouee, username: string): Resultat | null {
  if (p.genre === "royale") {
    const mien = p.classement.find((l) => l.username === username);
    if (!mien) return null;
    return {
      id: p.id,
      genre: "royale",
      quand: p.quand,
      theme: p.theme,
      issue: issueParmi(p.vainqueurs, username),
      contre: `Battle Royale à ${p.joueurs}`,
      bilan: `${rangLisible(mien.rang)} sur ${p.joueurs}`,
      lien: `/royale/${p.id}`,
    };
  }
  const mien = p.classement.find((l) => l.username === username);
  if (!mien) return null;
  const aEgalite = p.classement.filter((l) => l.rang === mien.rang).length;
  return {
    id: p.id,
    genre: "partie",
    quand: p.quand,
    theme: p.theme,
    issue: issueDuRang(mien.rang, aEgalite),
    contre: `Multijoueur à ${p.joueurs}`,
    bilan: `${rangLisible(mien.rang)} sur ${p.joueurs}`,
    lien: `/multi/${p.id}`,
  };
}

/** Toutes les parties terminées, la plus récente en tête. */
export async function listerResultats(username: string): Promise<Resultat[]> {
  const [duels, parties] = await Promise.all([listDuelHistory(username), lirePartiesJouees(username)]);
  const enDuel: Resultat[] = duels.map((d) => ({
    id: d.id,
    genre: "duel",
    quand: d.createdAt,
    theme: d.theme,
    issue: d.myScore > d.opponentScore ? "victoire" : d.myScore < d.opponentScore ? "defaite" : "nul",
    contre: d.opponent ?? "Adversaire inconnu",
    bilan: `${d.myScore}–${d.opponentScore}`,
    lien: null,
  }));
  // Une manche de Playoffs n'est pas une partie : son match l'est (listerLePalmares).
  const aPlusieurs = parties.flatMap((p) => (p.genre === "partie" && p.manche ? [] : (resultatDePartie(p, username) ?? [])));
  return [...enDuel, ...aPlusieurs].sort((a, b) => b.quand.getTime() - a.quand.getTime());
}

/**
 * Ce que compte le palmarès : les parties, et les matchs de Playoffs.
 *
 * Il ne comptait pas les matchs — leurs manches sont écartées des parties
 * jouées, et le match lui-même n'était pas lu. Pierre, le 30 octobre 2026 :
 * les compter dans les victoires et les défaites. Un match y vaut une partie,
 * quel que soit son nombre de manches.
 */
export async function listerLePalmares(username: string): Promise<Resultat[]> {
  const [resultats, matchs] = await Promise.all([listerResultats(username), lireMatchsJoues(username)]);
  return [...resultats, ...matchs.map((m) => resultatDeMatch(m, username))].sort((a, b) => b.quand.getTime() - a.quand.getTime());
}

export interface ResultatsParTheme {
  theme: string;
  victoires: number;
  defaites: number;
  nuls: number;
}

export interface Palmares {
  victoires: number;
  defaites: number;
  nuls: number;
  serieEnCours: { issue: "victoire" | "defaite"; longueur: number } | null;
  meilleureSerie: number;
  parTheme: ResultatsParTheme[];
}

/**
 * Le palmarès, tiré des résultats — pur, pour se relire sans base.
 *
 * `resultats` arrive le plus récent en tête : la série en cours se compte en
 * remontant depuis aujourd'hui, et s'arrête au premier résultat qui la casse ;
 * un nul la casse aussi. La meilleure série, elle, se compte dans l'ordre où
 * les parties ont été jouées.
 */
export function palmaresDe(resultats: readonly Resultat[]): Palmares {
  let victoires = 0;
  let defaites = 0;
  let nuls = 0;
  let serieEnCours: Palmares["serieEnCours"] = null;
  let serieCassee = false;
  const parTheme = new Map<string, ResultatsParTheme>();

  for (const r of resultats) {
    if (r.issue === "victoire") victoires++;
    else if (r.issue === "defaite") defaites++;
    else nuls++;

    if (!serieCassee) {
      if (r.issue === "nul") serieCassee = true;
      else if (!serieEnCours) serieEnCours = { issue: r.issue, longueur: 1 };
      else if (serieEnCours.issue === r.issue) serieEnCours.longueur++;
      else serieCassee = true;
    }

    // La même matière que le rendement : une partie sur plusieurs matières
    // ne se répartit pas entre elles.
    const theme = matiereDe(r.theme);
    const t = parTheme.get(theme) ?? { theme, victoires: 0, defaites: 0, nuls: 0 };
    if (r.issue === "victoire") t.victoires++;
    else if (r.issue === "defaite") t.defaites++;
    else t.nuls++;
    parTheme.set(theme, t);
  }

  let meilleureSerie = 0;
  let courante = 0;
  for (const r of [...resultats].reverse()) {
    courante = r.issue === "victoire" ? courante + 1 : 0;
    meilleureSerie = Math.max(meilleureSerie, courante);
  }

  return {
    victoires,
    defaites,
    nuls,
    serieEnCours,
    meilleureSerie,
    parTheme: [...parTheme.values()].sort(
      (a, b) => b.victoires + b.defaites + b.nuls - (a.victoires + a.defaites + a.nuls),
    ),
  };
}
