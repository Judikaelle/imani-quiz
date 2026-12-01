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

/**
 * Les filtres de l'onglet, dans l'ordre où ils se lisent. Leur nom se lit dans
 * le dictionnaire (`t.collection.parties.modes`) : le fichier part dans le
 * navigateur avec l'onglet, et chaque langue y met le sien.
 */
export const MODES_DE_L_HISTORIQUE: readonly ModeDHistoire[] = ["multi", "playoffs", "royale", "entrainement", "duel"];

/**
 * Ce qui se lit à gauche d'une ligne — contre qui, ou à combien. Un code et
 * ses paramètres, jamais une phrase : l'écran la met dans la langue de qui lit
 * (`t.collection.parties.intitules`).
 */
export type Intitule =
  | { code: "multi"; joueurs: number }
  | { code: "royale"; joueurs: number }
  | { code: "playoffs"; bo: number; adversaire: string }
  | { code: "playoffs-table"; bo: number; joueurs: number }
  | { code: "duel"; adversaire: string | null }
  | { code: "entrainement" };

/** Ce qu'une partie a donné : un rang, ou un score. */
export type Bilan = { code: "rang"; rang: number; sur: number } | { code: "score"; moi: number; autre: number };

/** Ce qui se lit sous le titre d'une ligne : la matière, et ce qui distingue la partie. */
export type SousTitre =
  | { code: "matiere"; nom: string }
  | { code: "manches" }
  | { code: "seance"; nom: string; questions: number };

/** Ce qui se lit à droite d'une ligne : le bilan, avec l'issue en mot pour un duel ou un match. */
export type ResultatDeLigne =
  | (Bilan & { issue?: Issue })
  | { code: "seance"; justes: number; repondues: number }
  | { code: "a-reprendre" };

/** La couleur d'un résultat. Une séance n'est ni gagnée ni perdue : elle se lit à sa part de justes. */
export type Ton = "victoire" | "defaite" | "nul" | "neutre" | "en-cours";

export interface LigneDHistoire {
  /** Unique dans l'historique : le mode et l'identifiant. */
  cle: string;
  mode: ModeDHistoire;
  /** En millisecondes : le jour se calcule dans le fuseau de qui lit. */
  quand: number;
  titre: Intitule;
  /** Les matières, et ce qui distingue la partie. */
  sousTitre: SousTitre;
  /** Ce qu'elle a donné : « 1er sur 4 », « Victoire 2–1 », « 8 sur 10 ». */
  resultat: ResultatDeLigne;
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

export function ligneDeResultat(r: Resultat, noms: NomsDesMatieres): LigneDHistoire {
  const mode: ModeDHistoire = r.genre === "partie" ? "multi" : r.genre;
  return {
    cle: `${mode}:${r.id}`,
    mode,
    quand: r.quand.getTime(),
    // Un duel dit contre qui ; une partie à plusieurs, à combien — `contre` le porte déjà.
    titre: r.contre,
    sousTitre: { code: "matiere", nom: noms(r.theme) },
    resultat: mode === "duel" ? { ...r.bilan, issue: r.issue } : r.bilan,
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
    contre:
      autres.length === 1
        ? { code: "playoffs", bo: m.maxRounds, adversaire: playerName(autres[0]) }
        : { code: "playoffs-table", bo: m.maxRounds, joueurs: m.joueurs.length },
    bilan: { code: "score", moi: m.wins[username] ?? 0, autre: meilleurAutre },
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
    sousTitre: distinctes.length === 1 ? { code: "matiere", nom: noms(distinctes[0]) } : { code: "manches" },
    resultat: { ...r.bilan, issue: r.issue },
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
    titre: { code: "entrainement" },
    sousTitre: { code: "seance", nom: noms(s.theme), questions: s.total },
    resultat: finie ? { code: "seance", justes: s.justes, repondues: s.repondues } : { code: "a-reprendre" },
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
