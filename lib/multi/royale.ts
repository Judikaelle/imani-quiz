/**
 * Les règles du Battle Royale, sans base ni horloge.
 *
 * Même convention que lib/multi/regles.ts, dont ce fichier est le voisin : ce
 * qui décide se teste sans monter une partie. Le mode ne change rien au
 * déroulé d'une question — c'est ce qui se passe ENTRE deux questions qui lui
 * appartient : une vie en moins, une élimination, et la fin quand il ne reste
 * qu'une personne.
 */

export interface ReponseDeTour {
  username: string;
  correct: boolean;
}

/**
 * Qui perd une vie à la fin de cette question.
 *
 * Une mauvaise réponse ou le silence coûtent la même chose — c'est la règle
 * annoncée aux joueurs, et elle n'a pas de demi-mesure.
 *
 * `actifs` est construit par l'appelant : il en a déjà retiré les partis et
 * les éliminés, qui n'ont plus de vie à perdre.
 */
export function perdentUneVie(actifs: string[], reponses: ReponseDeTour[]): string[] {
  return actifs.filter((u) => {
    const sienne = reponses.find((r) => r.username === u);
    return !sienne || !sienne.correct;
  });
}

export interface JoueurRoyale {
  username: string;
  vies: number;
  abandonne: boolean;
}

/**
 * Éliminé, c'est-à-dire : plus de vie, mais toujours là.
 *
 * À ne pas confondre avec parti (`abandonne`), qui est presque l'inverse :
 * l'éliminé continue de regarder la partie, le parti a fermé l'onglet. C'est
 * la distinction qui rend le mode jouable à cinquante — on tombe tôt, et on
 * reste.
 */
export function estElimine(j: JoueurRoyale): boolean {
  return !j.abandonne && j.vies <= 0;
}

/** Qui est encore en lice : ni parti, ni à court de vies. */
export function survivants(joueurs: JoueurRoyale[]): string[] {
  return joueurs.filter((j) => !j.abandonne && j.vies > 0).map((j) => j.username);
}

/**
 * La partie est-elle finie ?
 *
 * Au dernier debout — ou quand il ne reste personne, ce qui arrive dès que les
 * derniers survivants se trompent tous sur la même question. Les deux cas
 * tiennent dans la même comparaison, et c'est voulu : une partie qui
 * continuerait à zéro survivant ne finirait jamais.
 */
export function royaleTerminee(joueurs: JoueurRoyale[]): boolean {
  return survivants(joueurs).length <= 1;
}

/**
 * Qui a gagné.
 *
 * La dernière personne debout, normalement. Mais si tout le monde est tombé
 * sur la même question, ce sont celles et ceux tombés au dernier tour : un
 * Battle Royale sans vainqueur serait une fin ratée, et l'ex aequo décrit le
 * mieux ce qui s'est passé.
 *
 * `elimineAuTour` porte, pour chaque éliminé, l'index de la question qui l'a
 * emporté — la colonne `partie_joueur.elimine_au_tour`.
 */
export function vainqueursRoyale(joueurs: JoueurRoyale[], elimineAuTour: Map<string, number>): string[] {
  const debout = survivants(joueurs);
  if (debout.length > 0) return debout;
  const elimines = joueurs.filter(estElimine).map((j) => j.username);
  if (elimines.length === 0) return [];
  const dernier = Math.max(...elimines.map((u) => elimineAuTour.get(u) ?? -1));
  return elimines.filter((u) => (elimineAuTour.get(u) ?? -1) === dernier);
}

/**
 * Une question de royale est-elle close ?
 *
 * Au chrono, et à rien d'autre. Ni la grâce de quarante-cinq secondes — elle
 * est faite pour laisser poser une certitude, et la royale n'en mise pas — ni
 * la fermeture anticipée quand tout le monde s'est engagé, même si les
 * cinquante ont répondu en quatre secondes.
 *
 * Ce n'est pas une paresse : c'est la précondition du transport. Le client ne
 * peut viser sa charnière — et donc se taire pendant quinze secondes — que si
 * l'instant de résolution est connu d'avance. Une question qui pourrait se
 * fermer plus tôt devrait être guettée, donc sondée, et il n'y aurait plus de
 * silence à acheter.
 *
 * Le prix est l'air mort d'une question facile. Il se comble à l'écran, pas
 * au réseau.
 */
export function questionCloseRoyale(elapsedMs: number, limitMs: number): boolean {
  return elapsedMs >= limitMs;
}

/**
 * La taille d'un lot de rallongement.
 *
 * Vingt : assez gros pour qu'une partie médiane n'en tire qu'un seul, assez
 * petit pour que la colonne question_ids reste sous deux kilo-octets dans
 * presque toutes les parties. Sa taille n'est d'ailleurs pas le risque —
 * deux cents questions font sept kilo-octets, trois ordres de grandeur sous
 * les limites de SQLite ; ce qu'elle coûte, c'est d'être relue en entier à
 * chaque lecture de la partie, et à trois requêtes par seconde c'est de
 * l'ordre du rien.
 */
export const LOT_ROYALE = 20;

/** Combien de questions d'avance on garde devant soi. */
export const MARGE_ROYALE = 5;

/**
 * Faut-il aller chercher d'autres questions ?
 *
 * Un lot D'AVANCE, jamais à l'épuisement. À l'épuisement, le tirage se paie
 * dans la requête de charnière — celle que quarante-neuf personnes attendent
 * pour voir la question suivante, et qui a besoin de l'énoncé tout de suite
 * pour dater son départ. Cinq questions d'avance, c'est soixante-quinze
 * secondes à quinze secondes la question : de quoi absorber un tirage lent,
 * et assez court pour qu'une partie qui s'arrête tôt n'ait pas tiré pour rien.
 */
export function fautRallonger(nbQuestions: number, suivante: number, marge = MARGE_ROYALE): boolean {
  return nbQuestions - suivante <= marge;
}
