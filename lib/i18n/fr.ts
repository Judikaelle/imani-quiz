/**
 * Le dictionnaire de référence : tout le texte de l'interface, rangé par écran.
 * Les chaînes restent ordinaires (pas de `as const`) pour que `Dictionnaire`
 * en fasse des `string`, que chaque langue peut remplir.
 */
export const fr = {
  commun: {},
  /** Rangée par slug (`cg-histoire`) ; vide en français, qui vient de la base. */
  matieres: {} as Record<string, string>,
  langue: {
    titre: "Langue",
    aide: "La langue de l'interface. Les questions restent en français pour l'instant.",
  },
  meta: {
    titre: "Tricky Quiz",
    description: "Quiz à plusieurs, en temps réel",
  },
};

export type Dictionnaire = typeof fr;
