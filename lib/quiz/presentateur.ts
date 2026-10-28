import { type Figure, figureDeBot } from "@/lib/figure/figure";

/**
 * Qui annonce la question pendant sa lecture, et ce qu'il en dit.
 *
 * Pendant que l'énoncé s'écrit, l'écran disait en capitales « Lecture de la
 * question… », puis « Les réponses arrivent… ». Pierre, le 28 octobre 2026,
 * voulait à la place une figure qui parle, comme celle qui s'avance au milieu
 * de la trappe du Battle Royale pour dire le mot de la fin — et « un avatar
 * random par partie » : une figure tirée pour la partie, la même d'une
 * question à l'autre, et la même chez tout le monde.
 *
 * Tout se tire d'une graine — l'identifiant de la partie, ou du match pour
 * les Playoffs, qui gardent leur présentateur d'une manche à l'autre. Rien ne
 * passe par le serveur : chaque écran tire la même chose de la même graine.
 */

export type Situation = "lecture" | "reponses";

/**
 * Ce que dit le présentateur, au choix pour chaque situation : une seule
 * réplique, redite à chaque question, s'userait dès la troisième.
 *
 * Il parle à la table, d'où le « vous ».
 */
export const REPLIQUES: Record<Situation, readonly string[]> = {
  lecture: [
    "Chut, je lis…",
    "Écoutez bien…",
    "Je vous la lis…",
    "Lisez jusqu’au bout…",
    "Celle-là, je l’aime bien…",
    "Attention, elle a un piège…",
  ],
  reponses: [
    "Les réponses arrivent !",
    "À vous de jouer !",
    "Et voici les propositions !",
    "À vos marques…",
    "Le chrono va partir !",
    "Faites vos jeux !",
  ],
};

function hacher(texte: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * La figure du présentateur : tirée de la graine, sans reprendre la
 * silhouette de quelqu'un à la table — la règle des bots (`figureDeBot`) : on
 * ne doit pas croire que c'est Tony qui parle.
 */
export function figureDuPresentateur(graine: string, prises: ReadonlySet<string>): Figure {
  return figureDeBot(`presentateur:${graine}`, prises);
}

/**
 * Sa réplique pour la question `rang` : la même chez tout le monde, et jamais
 * celle de la question d'avant, pour qu'on voie qu'il parle à nouveau.
 */
export function repliqueDu(graine: string, rang: number, situation: Situation): string {
  const liste = REPLIQUES[situation];
  // De la première question jusqu'à celle-ci : écarter la réplique tirée
  // seulement quand elle redit celle d'avant ne suffit pas, puisque celle
  // d'avant a pu être écartée elle-même.
  let precedente = -1;
  for (let r = 0; r <= rang; r++) {
    const k = hacher(`${graine}:${situation}:${r}`) % liste.length;
    precedente = k === precedente ? (k + 1) % liste.length : k;
  }
  return liste[precedente];
}
