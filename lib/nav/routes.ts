import type { Dictionnaire } from "@/lib/i18n/fr";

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
  /**
   * Ce qu'annonce le bouton, pour que l'on sache où l'on va avant d'appuyer :
   * la clé du nom dans le dictionnaire (`nav.destinations`), que l'écran met
   * dans la langue de la personne.
   */
  cle: CleDeDestination;
}

export type CleDeDestination = keyof Dictionnaire["nav"]["destinations"];
export type CleDeTitre = keyof Dictionnaire["nav"]["titres"];

/**
 * Le repère qui porte le contenu de l'écran.
 *
 * Posé par app/layout.tsx, visé par le changement d'écran pour y déplacer le
 * focus, et par la manette pour savoir où poser son curseur en arrivant : la
 * barre système est rendue avant lui, et sans cette distinction le curseur se
 * posait sur le bouton retour plutôt que sur le premier élément de la page.
 */
export const CONTENU_ID = "contenu";

const ACCUEIL: Destination = { href: "/", cle: "menu" };
const JOUER: Destination = { href: "/jouer", cle: "jouer" };
const HISTORIQUE: Destination = { href: "/historique", cle: "historique" };

/**
 * L'Historique ouvre une partie jouée en le disant dans l'adresse
 * (`?depuis=historique`) : le retour y ramène alors, au lieu de Jouer.
 *
 * Pierre, le 1er novembre 2026 : on ouvrait le résultat d'une partie depuis
 * l'Historique, et le retour menait au choix du mode. Le parent d'une salle
 * est Jouer — c'est juste pour qui vient de finir une partie, et faux pour qui
 * relit les siennes. L'adresse le porte, plutôt qu'une mémoire de navigation :
 * une page rechargée sait encore d'où elle vient.
 */
export const depuisLHistorique = (lien: string) => `${lien}${lien.includes("?") ? "&" : "?"}depuis=historique`;

/** Les écrans que porte /jouer, et qui y retournent plutôt qu'au menu. */
const ECRANS_JEU = new Set(["/multi", "/royale", "/solo"]);

/**
 * Une salle de partie à plusieurs : /multi/<id>, mais pas /multi/match, qui
 * a la même forme sans en être une — c'est l'écran de création des Playoffs.
 *
 * L'exception est écrite une seule fois : quand le duel avait la même, deux
 * fonctions en tenaient chacune leur liste, et quitter l'écran des Playoffs
 * demandait de confirmer l'abandon d'une partie qui n'avait pas commencé.
 */
export const estSalleMulti = (pathname: string) => /^\/multi\/[^/]+$/.test(pathname) && pathname !== "/multi/match";
/** Une salle de Playoffs à plusieurs : /multi/match/<id>. */
export const estSalleMatchMulti = (pathname: string) => /^\/multi\/match\/[^/]+$/.test(pathname);
/**
 * Une salle de Battle Royale : /royale/<id>.
 *
 * Arrivée la dernière, et oubliée ici : sans elle, une royale se quittait sans
 * confirmation et sans prévenir le serveur — un appui sur B suffisait à sortir
 * d'une partie à cinquante. Un mode doit être déclaré dans chacune des
 * fonctions qui suivent, et rien d'autre ne le rappelle que routes.test.ts.
 */
export const estSalleRoyale = (pathname: string) => /^\/royale\/[^/]+$/.test(pathname);
/**
 * Une séance d'entraînement : /solo/<id>, mais pas son bilan, qui vit une
 * adresse plus loin et ne s'abandonne pas — il n'y a plus rien à quitter.
 */
export const estSeanceSolo = (pathname: string) => /^\/solo\/[^/]+$/.test(pathname);

/**
 * Le panneau d'administration, /debug : il a sa propre coque
 * (components/debug/coque.tsx), et rien du jeu ne s'y pose — ni barre
 * système, ni langue, ni « Un retour ? », ni signature, ni menu de pause.
 */
export const estAdministration = (pathname: string) => pathname === "/debug" || pathname.startsWith("/debug/");

/**
 * Le parent d'un chemin, ou null si l'on est déjà à la racine.
 *
 * Les identifiants de partie sont reconnus par leur forme plutôt qu'énumérés.
 * Une salle remonte à Jouer : elle remontait vers l'écran qui l'avait créée,
 * mais depuis que la configuration s'est fondue dans le salon (30 octobre
 * 2026), /multi et /royale OUVRENT un salon — y revenir en aurait ouvert un
 * autre.
 */
export function parentOf(pathname: string, depuis: string | null = null): Destination | null {
  if (pathname === "/" || pathname.startsWith("/login")) return null;
  if (depuis === "historique" && (estSalleMatchMulti(pathname) || estSalleMulti(pathname) || estSalleRoyale(pathname) || pathname.startsWith("/solo/"))) {
    return HISTORIQUE;
  }
  if (estSalleMatchMulti(pathname) || estSalleMulti(pathname) || estSalleRoyale(pathname) || pathname === "/multi/match") return JOUER;
  if (pathname.startsWith("/solo/")) return { href: "/solo", cle: "solo" };
  // Les trois modes vivent sous Jouer : y revenir rend le choix qu'on vient
  // de faire, et non le menu d'où l'on était parti deux écrans plus tôt.
  if (ECRANS_JEU.has(pathname)) return JOUER;
  return ACCUEIL;
}

/**
 * Quitter cet écran signifie-t-il abandonner une partie ?
 *
 * Les salles de partie et de match, et elles seules : ailleurs, revenir n'a
 * aucune conséquence et demander confirmation serait une friction gratuite.
 */
export function isInGame(pathname: string): boolean {
  return (
    estSalleMatchMulti(pathname) ||
    estSalleMulti(pathname) ||
    estSalleRoyale(pathname) ||
    estSeanceSolo(pathname)
  );
}

/**
 * Le nom d'un écran, tel qu'il est annoncé au changement de page.
 *
 * Une navigation côté client ne recharge pas le document : sans annonce, un
 * lecteur d'écran reste muet et le focus demeure sur le lien qu'on vient de
 * quitter. Ces libellés sont ceux du menu, pour que ce qui est entendu
 * corresponde à ce qui a été choisi.
 */
const TITRES: Record<string, CleDeTitre> = {
  "/": "accueil",
  "/jouer": "jouer",
  "/multi": "multi",
  "/multi/match": "matchMulti",
  "/royale": "royale",
  "/historique": "historique",
  "/historique/statistiques": "statistiques",
  "/historique/questions": "questions",
  "/historique/album": "album",
  "/solo": "solo",
  "/options": "options",
  "/nouveautes": "nouveautes",
  "/a-propos": "aPropos",
  "/accessibilite": "accessibilite",
  "/debug": "debug",
  "/login": "connexion",
};

/** Quel nom porte cet écran : la clé dans `nav.titres`. */
export function cleDeTitre(pathname: string): CleDeTitre {
  const connu = TITRES[pathname];
  if (connu) return connu;
  if (estSalleMatchMulti(pathname)) return "salonMatchMulti";
  if (estSalleMulti(pathname)) return "salleMulti";
  if (estSalleRoyale(pathname)) return "salleRoyale";
  if (estSeanceSolo(pathname)) return "seanceSolo";
  if (pathname.endsWith("/recap")) return "bilan";
  return "ailleurs";
}

export const titleOf = (pathname: string, t: Dictionnaire): string => t.nav.titres[cleDeTitre(pathname)];

/**
 * La partie à abandonner en quittant cet écran, s'il y en a une.
 *
 * La barre système est globale et ne connaît ni la partie ni le match qu'elle
 * a sous les yeux : elle les lit dans l'adresse. Déduire ici plutôt que dans
 * le composant permet de vérifier qu'un écran du menu — /multi/match, qui a
 * la forme d'une salle sans en être une — n'abandonne rien du tout.
 */
export type AbandonTarget = { kind: "multi" | "multi-match"; id: string };

export function abandonTargetOf(pathname: string): AbandonTarget | null {
  const matchMulti = /^\/multi\/match\/([^/]+)$/.exec(pathname);
  if (matchMulti) return { kind: "multi-match", id: matchMulti[1] };
  const multi = /^\/multi\/([^/]+)$/.exec(pathname);
  if (multi && estSalleMulti(pathname)) return { kind: "multi", id: multi[1] };
  // Une royale est une partie comme une autre pour le serveur : elle se quitte
  // par quitterPartieAction, celui que RoyalePlay appelle lui-même.
  const royale = /^\/royale\/([^/]+)$/.exec(pathname);
  if (royale) return { kind: "multi", id: royale[1] };
  return null;
}

/**
 * Quitter cet écran demande-t-il de confirmer ?
 *
 * L'adresse dit qu'on est sur l'écran d'une partie ; seul l'état dit qu'elle
 * tourne encore. Le tableau des résultats vit à la même adresse que la
 * question qui vient d'être posée, et on ne l'abandonne pas — il n'y a plus
 * rien à abandonner.
 */
export function demandeConfirmation(pathname: string, partieEnCours: boolean): boolean {
  return isInGame(pathname) && partieEnCours;
}

export interface BoutonsNav {
  /** Vers où revient le bouton retour, ou null s'il ne doit pas s'afficher. */
  retour: Destination | null;
  /** Le bouton menu principal, qui n'a pas lieu d'être quand on y est déjà. */
  menu: boolean;
}

/**
 * Ce que la barre système montre en haut à gauche.
 *
 * Pendant une partie, le retour disparaît — on ne recule pas d'un clic distrait
 * au milieu d'une question — mais le menu reste : il faut toujours une sortie
 * visible, et celle-ci demande confirmation. Rendre null quand il n'y a rien à
 * montrer évite une barre vide sur l'accueil et la connexion.
 */
export function boutonsDeNavigation(pathname: string, partieEnCours: boolean, depuis: string | null = null): BoutonsNav | null {
  // La connexion garde ses coins vides : on n'y est pas encore chez soi, et
  // le menu y renverrait vers un écran qu'on n'a pas le droit de voir.
  if (pathname.startsWith("/login")) return null;
  const parent = parentOf(pathname, depuis);
  return {
    // Le menu sur tous les écrans, y compris le menu lui-même. Un coin qui se
    // vide d'un écran à l'autre se cherche à chaque fois ; un repère qui ne
    // bouge jamais s'atteint sans regarder — c'est ce qu'on attend d'un HUD.
    menu: true,
    // Le retour ne s'ajoute qu'au deuxième cran — là où revenir ne veut pas
    // dire rentrer. Sur un écran de menu, les deux boutons feraient doublon.
    // Il disparaît pendant une partie : on ne recule pas d'un clic distrait.
    // `parent` est nul sur l'accueil : il n'y a rien derrière.
    retour: !parent || parent.href === "/" || demandeConfirmation(pathname, partieEnCours) ? null : parent,
  };
}
