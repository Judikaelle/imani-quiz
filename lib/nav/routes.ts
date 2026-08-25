/**
 * D'où l'on vient, écran par écran.
 *
 * Le retour s'appuyait sur history.back(), qui n'est pas l'historique du jeu
 * mais celui du navigateur : après une redirection de connexion ou une arrivée
 * par lien direct, « retour » sortait de l'app ou atterrissait ailleurs. Chaque
 * écran déclare donc son parent, et le retour y va — quel que soit le chemin
 * emprunté pour arriver.
 */
export interface Destination {
  href: string;
  /** Ce qu'annonce le bouton, pour que l'on sache où l'on va avant d'appuyer. */
  label: string;
}

const ACCUEIL: Destination = { href: "/", label: "Menu" };

/**
 * Une salle de duel : /duel/<id>, mais ni /duel/match ni /duel/stats, qui sont
 * des écrans du menu portés par la même forme d'URL.
 *
 * Écrit une seule fois, parce que les deux fonctions ci-dessous avaient chacune
 * leur liste d'exceptions et qu'une seule des deux était complète : quitter
 * l'écran des Playoffs demandait de confirmer l'abandon d'une partie qui
 * n'avait pas commencé.
 */
const ECRANS_MENU = new Set(["/duel/match", "/duel/stats"]);
const estSalleDuel = (pathname: string) => /^\/duel\/[^/]+$/.test(pathname) && !ECRANS_MENU.has(pathname);
const estSalleMatch = (pathname: string) => /^\/duel\/match\/[^/]+$/.test(pathname);

/**
 * Le parent d'un chemin, ou null si l'on est déjà à la racine.
 *
 * Les identifiants de partie sont reconnus par leur forme plutôt qu'énumérés :
 * la salle d'un duel remonte vers l'écran qui l'a créée, pas vers le menu.
 */
export function parentOf(pathname: string): Destination | null {
  if (pathname === "/" || pathname.startsWith("/login")) return null;
  if (estSalleMatch(pathname)) return { href: "/duel/match", label: "Playoffs" };
  if (estSalleDuel(pathname)) return { href: "/duel", label: "Duel" };
  return ACCUEIL;
}

/**
 * Quitter cet écran signifie-t-il abandonner une partie ?
 *
 * Les salles de duel et de match, et elles seules : ailleurs, revenir n'a
 * aucune conséquence et demander confirmation serait une friction gratuite.
 */
export function isInGame(pathname: string): boolean {
  return estSalleMatch(pathname) || estSalleDuel(pathname);
}
