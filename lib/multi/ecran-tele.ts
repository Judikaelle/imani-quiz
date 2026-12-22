/**
 * L'écran télé : jouer à plusieurs dans un même salon, sur un même écran.
 *
 * Tony, le 22 décembre 2026 : « le jeu tourne sur une télé et tout le monde
 * peut jouer ». L'hôte bascule son écran en télé depuis le salon : il quitte
 * la table — pas de ligne dans partie_joueur, donc ni classé ni attendu — et
 * montre ce que tout le monde regarde ensemble. Chacun rejoint au téléphone en
 * scannant le QR code du salon, qui mène au lien d'invitation /rejoindre/<code>
 * (et à l'entrée sans compte, par un pseudo).
 *
 * Le téléphone garde le secret, et c'est pour ça qu'on l'a préféré aux
 * manettes : réponse et confiance se choisissent sur un écran que personne
 * d'autre ne voit.
 *
 * L'hôte n'étant plus assis, les règles qui lui donnaient la main en le
 * cherchant parmi les joueurs ne le trouvaient plus : il ne pouvait plus
 * lancer, ni régler, ni arbitrer — et la partie n'aurait avancé qu'au repli,
 * sur le sondage d'un téléphone. Tout passe donc par ici.
 */

import { estBot } from "@/lib/multi/bots";

export interface PartieAvecEcran {
  hostUsername: string;
  ecranTele?: boolean | null;
}

/** Cet écran est-il la télé de la partie ? */
export function estLaTele(partie: PartieAvecEcran, username: string): boolean {
  return !!partie.ecranTele && partie.hostUsername === username;
}

/**
 * Peut-il ouvrir la salle et la sonder ? Les joueurs assis, et la télé — qui
 * n'est pas assise.
 */
export function peutVoirLaSalle(partie: PartieAvecEcran, assis: readonly { username: string }[], username: string): boolean {
  return estLaTele(partie, username) || assis.some((j) => j.username === username);
}

export interface AssisAvecRole {
  username: string;
  abandonne: boolean;
}

/**
 * Le chef de table : le téléphone qui tient la télécommande.
 *
 * Personne n'est assis à côté d'une télé : sans lui, lancer la partie,
 * régler le salon ou passer le projecteur demandait de se lever pour aller
 * jusqu'à la souris. C'est la première personne arrivée qui reste — l'ordre
 * de la table, qui est celui des arrivées. Si elle s'en va, la télécommande
 * passe à la suivante, sans qu'on ait rien à décider.
 *
 * Jamais un bot (il n'a pas d'écran), et personne hors du mode télé : là,
 * c'est l'hôte qui mène, assis à sa place.
 */
export function chefDeTable(partie: PartieAvecEcran, assis: readonly AssisAvecRole[]): string | null {
  if (!partie.ecranTele) return null;
  return assis.find((j) => !j.abandonne && !estBot(j.username))?.username ?? null;
}

/**
 * Peut-il piloter la salle — lancer, régler, retirer, relancer ? L'hôte, comme
 * toujours ; et, devant une télé, le chef de table depuis son téléphone.
 */
export function peutPiloter(partie: PartieAvecEcran, assis: readonly AssisAvecRole[], username: string): boolean {
  return partie.hostUsername === username || chefDeTable(partie, assis) === username;
}

/**
 * Ce que le téléphone dit à la fin, quand la télé a fini son récap (Tony,
 * 22 décembre 2026) : « juste un truc du genre gagné, perdu, deuxième,
 * troisième ; un petit écran rigolo, d'encouragement ». Le classement entier
 * est sur la télé — le téléphone n'en garde que ce qui me regarde.
 */
export type IssueAuTelephone = "victoire" | "victoire-partagee" | "podium" | "milieu" | "derniere";

/**
 * Mon issue, d'après mon rang et ceux de la table (ex æquo : même rang).
 *
 * Premier rang avant tout ; puis la dernière place — à deux, la deuxième
 * place est une défaite, et elle se console autrement qu'un podium ; puis
 * le podium ; le reste est le milieu. Une table à égalité parfaite gagne
 * toute ensemble, elle n'a pas de dernière place.
 */
export function issueAuTelephone(monRang: number, rangs: readonly number[]): IssueAuTelephone {
  if (monRang === 1) return rangs.filter((r) => r === 1).length > 1 ? "victoire-partagee" : "victoire";
  if (monRang === Math.max(...rangs)) return "derniere";
  return monRang <= 3 ? "podium" : "milieu";
}

/**
 * Les sons qu'un téléphone joue devant une télé : ceux de ses propres gestes.
 *
 * Il était muet en entier — huit téléphones qui jouent la musique ou le
 * décompte avec une seconde de décalage, c'est un écho, pas une ambiance.
 * Mais muet, le geste ne répondait pas (Tony, 22 décembre 2026) : on touche
 * une proposition et rien ne dit qu'elle est prise. Le téléphone rend donc
 * le clic de chaque proposition et celui de la confiance, qui engage ; tout
 * ce qui raconte la partie — décompte, chrono, verdict, attente — reste à la
 * télé. Ni « option » : le survol d'une confiance, qu'un doigt déclenche en
 * même temps que le toucher, doublerait le clic.
 */
const SONS_DU_TELEPHONE: ReadonlySet<string> = new Set(["pick", "pick2", "pick3", "pick4", "commit"]);

export function sonDuTelephone(son: string): boolean {
  return SONS_DU_TELEPHONE.has(son);
}
