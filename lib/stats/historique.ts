import { playerName } from "@/lib/duel/display";
import { matieresEnTheme, slugsDeMatieres } from "@/lib/quiz/matieres";
import type { SeanceListee } from "@/lib/solo/queries";
import type { Issue, Resultat } from "@/lib/stats/resultats";

/**
 * L'historique : tout ce qu'une personne a joué, une ligne par partie, tous
 * modes confondus — l'onglet Parties de la page Historique.
 *
 * La liste vivait en bas des Statistiques, sous les courbes, et n'y comptait
 * ni les Playoffs ni les séances d'Entraînement. Pierre, le 30 octobre 2026 :
 * regrouper Statistiques et Mes erreurs sous un Historique, à onglets, et y
 * mettre les séances — tout ce qu'on a joué au même endroit.
 *
 * Pur : les lectures se font ailleurs (resultats.ts, matchs-joues.ts,
 * listerSeances), et ce fichier ne fait que les mettre en lignes. Il part
 * dans le navigateur avec l'onglet : il n'importe de resultats.ts, qui lit
 * la base, que des types — lib/depot/garde-client.test.ts y veille.
 */

export type ModeDHistoire = "multi" | "playoffs" | "royale" | "entrainement" | "duel";

/** Les filtres de l'onglet, dans l'ordre où ils se lisent. */
export const MODES_DE_L_HISTORIQUE: readonly { mode: ModeDHistoire; libelle: string }[] = [
  { mode: "multi", libelle: "Multijoueur" },
  { mode: "playoffs", libelle: "Playoffs" },
  { mode: "royale", libelle: "Battle Royale" },
  { mode: "entrainement", libelle: "Entraînement" },
  { mode: "duel", libelle: "Anciens duels" },
];

/** La couleur d'un résultat. Une séance n'est ni gagnée ni perdue : elle se lit à sa part de justes. */
export type Ton = "victoire" | "defaite" | "nul" | "neutre" | "en-cours";

export interface LigneDHistoire {
  /** Unique dans l'historique : le mode et l'identifiant. */
  cle: string;
  mode: ModeDHistoire;
  /** En millisecondes : le jour se calcule dans le fuseau de qui lit. */
  quand: number;
  titre: string;
  /** Les matières, et ce qui distingue la partie. */
  sousTitre: string;
  /** Ce qu'elle a donné : « 1er sur 4 », « Victoire 2–1 », « 8 sur 10 ». */
  resultat: string;
  ton: Ton;
  /** Son écran — classement, salon du match, bilan de séance —, ou null : un duel n'en a plus. */
  lien: string | null;
}

/** Un match de Playoffs terminé, tel que matchs-joues.ts le lit. */
export interface MatchJoue {
  id: string;
  quand: Date;
  maxRounds: number;
  /** Toute la table, soi compris. */
  joueurs: string[];
  /** Les manches gagnées, par joueur. */
  wins: Record<string, number>;
  /** Plusieurs quand la victoire est partagée. */
  vainqueurs: string[];
  /** Les matières des manches, à la convention de la colonne. */
  themes: (string | null)[];
}

/** Le nom des matières d'une partie : « Toutes les matières », « Histoire »… */
export type NomsDesMatieres = (theme: string | null) => string;

const MOT: Record<"victoire" | "defaite" | "nul", string> = { victoire: "Victoire", defaite: "Défaite", nul: "Égalité" };

export function ligneDeResultat(r: Resultat, noms: NomsDesMatieres): LigneDHistoire {
  const mode: ModeDHistoire = r.genre === "partie" ? "multi" : r.genre;
  return {
    cle: `${mode}:${r.id}`,
    mode,
    quand: r.quand.getTime(),
    // Un duel dit contre qui ; une partie à plusieurs, à combien — `contre` le porte déjà.
    titre: mode === "duel" ? `Duel contre ${r.contre}` : r.contre,
    sousTitre: noms(r.theme),
    resultat: mode === "duel" ? `${MOT[r.issue]} ${r.bilan}` : r.bilan,
    ton: r.issue,
    lien: r.lien,
  };
}

/** L'issue quand la partie désigne ses vainqueurs — une royale, un match : seul, partagé, ou pas du tout. */
export function issueParmi(vainqueurs: readonly string[], username: string): Issue {
  if (!vainqueurs.includes(username)) return "defaite";
  return vainqueurs.length > 1 ? "nul" : "victoire";
}

/**
 * Un match de Playoffs : une issue pour tout le match, ses manches n'en ont
 * pas à elles — elles lui appartiennent. Le score est le sien contre le
 * meilleur des autres.
 */
export function resultatDeMatch(m: MatchJoue, username: string): Resultat {
  const autres = m.joueurs.filter((u) => u !== username);
  const meilleurAutre = Math.max(0, ...autres.map((u) => m.wins[u] ?? 0));
  // Une seule matière pour tout le match, ou plusieurs : comme une partie
  // sur plusieurs matières, il ne se répartit pas entre elles.
  const distinctes = [...new Set(m.themes)];
  return {
    id: m.id,
    genre: "playoffs",
    quand: m.quand,
    theme: distinctes.length === 1 ? distinctes[0] : matieresEnTheme(distinctes.flatMap(slugsDeMatieres)),
    issue: issueParmi(m.vainqueurs, username),
    contre: autres.length === 1 ? `Playoffs BO${m.maxRounds} contre ${playerName(autres[0])}` : `Playoffs BO${m.maxRounds} à ${m.joueurs.length}`,
    bilan: `${m.wins[username] ?? 0}–${meilleurAutre}`,
    lien: `/multi/match/${m.id}`,
  };
}

export function ligneDeMatch(m: MatchJoue, moi: string, noms: NomsDesMatieres): LigneDHistoire {
  // L'issue, le titre et le score sont ceux que compte le palmarès.
  const r = resultatDeMatch(m, moi);
  // Une seule matière pour tout le match, ou une par manche.
  const distinctes = [...new Set(m.themes)];
  return {
    cle: `playoffs:${m.id}`,
    mode: "playoffs",
    quand: r.quand.getTime(),
    titre: r.contre,
    sousTitre: distinctes.length === 1 ? noms(distinctes[0]) : "Une matière par manche",
    resultat: `${MOT[r.issue]} ${r.bilan}`,
    ton: r.issue,
    lien: r.lien,
  };
}

export function ligneDeSeance(s: SeanceListee, noms: NomsDesMatieres): LigneDHistoire {
  const finie = s.finishedAt !== null;
  const part = s.repondues > 0 ? s.justes / s.repondues : null;
  return {
    cle: `entrainement:${s.id}`,
    mode: "entrainement",
    quand: s.createdAt.getTime(),
    titre: "Entraînement",
    sousTitre: `${noms(s.theme)} · ${s.total} question${s.total > 1 ? "s" : ""}`,
    resultat: finie ? `${s.justes} sur ${s.repondues}` : "À reprendre",
    // Les couleurs de la liste des séances, sur l'écran Entraînement : une
    // séance en cours est en attente, pas ratée.
    ton: !finie ? "en-cours" : part === null ? "neutre" : part >= 0.7 ? "victoire" : part >= 0.4 ? "nul" : "defaite",
    lien: finie ? `/solo/${s.id}/recap` : `/solo/${s.id}`,
  };
}

/** Tout, la plus récente en tête. */
export function historiqueDe(
  parts: { resultats: Resultat[]; matchs: MatchJoue[]; seances: SeanceListee[] },
  moi: string,
  noms: NomsDesMatieres,
): LigneDHistoire[] {
  return [
    ...parts.resultats.map((r) => ligneDeResultat(r, noms)),
    ...parts.matchs.map((m) => ligneDeMatch(m, moi, noms)),
    ...parts.seances.map((s) => ligneDeSeance(s, noms)),
  ].sort((a, b) => b.quand - a.quand);
}

/**
 * Les lignes regroupées par jour, dans leur ordre. `jourDe` donne la clé du
 * jour dans le fuseau de qui lit : le serveur ne le connaît pas.
 */
export function parJour(lignes: LigneDHistoire[], jourDe: (ms: number) => string): { jour: string; lignes: LigneDHistoire[] }[] {
  const groupes: { jour: string; lignes: LigneDHistoire[] }[] = [];
  for (const l of lignes) {
    const jour = jourDe(l.quand);
    const dernier = groupes.at(-1);
    if (dernier?.jour === jour) dernier.lignes.push(l);
    else groupes.push({ jour, lignes: [l] });
  }
  return groupes;
}
