/**
 * Les emotes : on s'exprime au-dessus de sa figure, pour toute la salle. Des
 * emotes GÉNÉRALES — on ne vise personne (Tony, Labo de la trappe, 14 octobre
 * 2026) : une réaction (un emoji, ou « GG ») ou une courte phrase.
 *
 * Ce que les autres voient : une bulle de bande dessinée au-dessus de la
 * figure, la figure qui joue un geste, et des particules propres à chaque
 * emote (confettis, « HA », larmes…, voir components/figure/particules-d-emotes).
 *
 * Ce module ne contient que le choix et les règles de temps — pur, sans
 * serveur ni réseau, pour que le serveur (qui écrit), le sondage (qui lit) et
 * l'écran (qui montre) appliquent exactement la même règle.
 */

export interface Emote {
  /** Ce qui s'écrit en base et s'affiche dans la bulle : un emoji, « GG », ou la phrase. */
  texte: string;
  /** Ce que les lecteurs d'écran annoncent. */
  nom: string;
  /** Réaction (grille, touches 1 à 0) ou phrase (pastilles). */
  genre: "reaction" | "phrase";
  /** Le @keyframes que la figure joue pendant l'emote (globals.css). */
  boucle: string;
}

/**
 * Les réactions, dans l'ordre des touches 1 à 9 puis 0. Pas de bras qui
 * flexe : Tony n'en voulait pas (14 octobre 2026).
 */
export const REACTIONS: readonly Emote[] = [
  { texte: "🎉", nom: "Fête", genre: "reaction", boucle: "emote-fete" },
  { texte: "😂", nom: "Mort de rire", genre: "reaction", boucle: "emote-rit" },
  { texte: "🔥", nom: "En feu", genre: "reaction", boucle: "emote-fete" },
  { texte: "😱", nom: "Panique", genre: "reaction", boucle: "emote-panique" },
  { texte: "😎", nom: "Trop facile", genre: "reaction", boucle: "emote-frime" },
  { texte: "🤔", nom: "Hmm", genre: "reaction", boucle: "emote-pense" },
  { texte: "👏", nom: "Bravo", genre: "reaction", boucle: "emote-salue" },
  { texte: "🙈", nom: "Je ne regarde pas", genre: "reaction", boucle: "emote-bas" },
  { texte: "😭", nom: "Larmes", genre: "reaction", boucle: "emote-bas" },
  { texte: "GG", nom: "Good game", genre: "reaction", boucle: "emote-haut" },
];

export const PHRASES: readonly Emote[] = [
  { texte: "Bravo !", nom: "Bravo !", genre: "phrase", boucle: "emote-salue" },
  { texte: "Bien joué !", nom: "Bien joué !", genre: "phrase", boucle: "emote-salue" },
  { texte: "Je le savais !", nom: "Je le savais !", genre: "phrase", boucle: "emote-haut" },
  { texte: "Hmm…", nom: "Hmm…", genre: "phrase", boucle: "emote-pense" },
  { texte: "Allez !", nom: "Allez !", genre: "phrase", boucle: "emote-fete" },
  { texte: "Ouf !", nom: "Ouf !", genre: "phrase", boucle: "emote-bas" },
  { texte: "Oups…", nom: "Oups…", genre: "phrase", boucle: "emote-panique" },
  { texte: "Trop dur", nom: "Trop dur", genre: "phrase", boucle: "emote-bas" },
  { texte: "Facile !", nom: "Facile !", genre: "phrase", boucle: "emote-frime" },
];

export const EMOTES: readonly Emote[] = [...REACTIONS, ...PHRASES];

/** Les récentes gardées dans le navigateur, en tête du menu : quatre, comme au labo. */
export const MAX_EMOTES_RECENTES = 4;

/**
 * La durée d'une emote vivante — celle de la bulle (2,6 s au labo). Le
 * sondage passe chaque seconde : c'est assez pour que tout le monde la voie.
 */
export const DUREE_DE_EMOTE_MS = 2600;

/**
 * L'écart minimal entre deux emotes d'un même joueur. Une seconde : assez pour
 * qu'un appui tenu sur les touches 1 à 0 ne fasse plus une écriture en base à
 * chaque répétition, assez peu pour qu'on change d'avis sans attendre.
 */
export const ECART_ENTRE_EMOTES_MS = 1000;

/** Trouve une emote par son texte, tel qu'écrit en base. */
export function emoteParTexte(texte: string): Emote | null {
  return EMOTES.find((e) => e.texte === texte) ?? null;
}

/** La boucle d'animation d'une emote — vide si inconnue. */
export function emoteBoucle(texte: string): string {
  return emoteParTexte(texte)?.boucle ?? "";
}

/** La réaction d'une touche du clavier, « 1 » à « 9 » puis « 0 » — null sinon. */
export function reactionDeTouche(touche: string): Emote | null {
  if (!/^[0-9]$/.test(touche)) return null;
  return REACTIONS[touche === "0" ? 9 : Number(touche) - 1] ?? null;
}

/** Une réaction tient en un emoji (ou « GG ») : la bulle la montre en grand. */
export function estUnEmoji(texte: string): boolean {
  return emoteParTexte(texte)?.genre === "reaction" && texte !== "GG";
}

/** Ce que la base garde de l'emote d'un joueur. */
export interface EmoteEcrite {
  emote?: string | null;
  emoteAtMs?: number | null;
}

/**
 * L'emote de ce joueur est-elle encore vivante ? Seulement si elle est écrite,
 * datée, et plus jeune que DUREE_DE_EMOTE_MS. Une emote ancienne n'est pas
 * effacée en base : elle est simplement ignorée à la lecture — aucune écriture
 * sur le chemin du sondage.
 */
export function emoteVive(j: EmoteEcrite, maintenant = Date.now()): string | null {
  if (!j.emote || j.emoteAtMs == null) return null;
  return maintenant - j.emoteAtMs < DUREE_DE_EMOTE_MS ? j.emote : null;
}

/**
 * L'emote de `auteur`, telle que `moi` doit la voir — ou rien.
 *
 * « Masquer les emotes des autres » (Options › Affichage) est une protection :
 * on doit pouvoir jouer sans recevoir les réactions de la salle. Elle cache
 * donc celles des autres, bulle, geste, particules et son — mais jamais la
 * mienne : je viens de l'envoyer, la voir partir dit que le bouton a répondu.
 * Le réglage ne coupe pas l'envoi, et les autres voient mes emotes selon le
 * leur.
 *
 * Une seule règle pour tous les écrans qui en montrent (les colonnes du
 * Battle Royale, le Récap), pour qu'aucun n'en oublie un morceau.
 */
export function emoteAMontrer(emote: string | null, auteur: string, moi: string, masquerLesAutres: boolean): string | null {
  if (!emote) return null;
  return masquerLesAutres && auteur !== moi ? null : emote;
}

/**
 * Ce joueur peut-il jouer une nouvelle emote maintenant ?
 *
 * Le serveur le demande avant d'écrire, et l'écran avant de montrer la bulle
 * tout de suite : c'est la seule défense contre un joueur qui martèle les
 * touches 1 à 0 (chaque emote est une écriture en base, et un geste qui change
 * toutes les 100 ms ne se lit plus à l'écran).
 *
 * @param precedente ce que la base garde de sa dernière emote
 * @param nouvelle le texte de l'emote qu'il veut jouer
 * @param maintenant l'heure, en millisecondes
 */
export function peutEmettre(precedente: EmoteEcrite, nouvelle: string, maintenant: number): boolean {
  if (!precedente.emote || precedente.emoteAtMs == null) return true;
  const ecoule = maintenant - precedente.emoteAtMs;
  // Une horloge qui recule daterait la précédente dans le futur : on laisse
  // partir plutôt que de bloquer les emotes le temps qu'elle rattrape.
  if (ecoule < 0) return true;
  if (ecoule < ECART_ENTRE_EMOTES_MS) return false;
  // La même, tant qu'elle se joue encore : la relancer ne montrerait rien de
  // plus, et coûterait une écriture.
  return !(nouvelle === precedente.emote && ecoule < DUREE_DE_EMOTE_MS);
}
