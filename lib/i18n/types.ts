import type { Dictionnaire } from "./fr";

type Fonction = (...args: never[]) => unknown;

/** L'arbre de `Dictionnaire`, chaque feuille facultative ; une fonction est une feuille. */
export type Traduction<T = Dictionnaire> = {
  [K in keyof T]?: T[K] extends Fonction ? T[K] : T[K] extends string ? string : Traduction<T[K]>;
};
