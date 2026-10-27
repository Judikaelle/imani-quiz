import type { Direction } from "./lecture";

/**
 * Ce que fait une touche du clavier, sur un écran qui se joue au clavier
 * (`data-clavier-fleches`) — la royale, depuis le 27 octobre 2026, à la
 * demande de Pierre.
 *
 * Les flèches font ce que fait la croix de la manette : elles déplacent le
 * curseur d'un bouton à son voisin dans la direction pressée. Retour fait ce
 * que fait B : il revient en arrière, ou referme la fenêtre ouverte. Entrée
 * clique déjà ce qui est sous le curseur, sans nous ; elle ne sert ici qu'à
 * poser le curseur quand rien ne l'a — comme une flèche. Échap ouvre déjà le
 * menu de pause (components/ui/system-bar.tsx).
 *
 * Une décision pure, et c'est pour ça qu'elle vit ici : le crochet de
 * navigation lit le document (où est le curseur, est-ce un champ), puis lui
 * demande quoi faire.
 */
export type ActionDuClavier = { quoi: "deplacer"; direction: Direction } | { quoi: "retour" } | { quoi: "entrer" } | null;

export interface ContexteDuClavier {
  /** Le curseur est dans un champ où l'on écrit : les touches lui appartiennent. */
  saisie: boolean;
  /** Le curseur est dans un groupe qui se règle lui-même aux flèches — les crans. */
  groupe: boolean;
  /** Rien n'a le curseur, ou seulement le corps de la page. */
  rienAuCurseur: boolean;
}

const DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

export function actionDuClavier(touche: string, c: ContexteDuClavier): ActionDuClavier {
  if (c.saisie) return null;
  const direction = DIRECTIONS[touche];
  if (direction) {
    if (c.groupe) return null;
    return c.rienAuCurseur ? { quoi: "entrer" } : { quoi: "deplacer", direction };
  }
  if (touche === "Backspace") return { quoi: "retour" };
  if (touche === "Enter" && c.rienAuCurseur) return { quoi: "entrer" };
  return null;
}
