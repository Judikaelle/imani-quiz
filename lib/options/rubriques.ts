/**
 * Les rubriques de l'écran Options.
 *
 * L'écran posait ses sept blocs à la suite, sur deux colonnes : le plein
 * écran, le son, la fiche des boutons de manette et le compte s'y
 * succédaient sans que rien ne dise lequel appartenait à quoi. Le plus gros
 * d'entre eux — la correspondance des boutons — n'est même pas un réglage,
 * mais de la documentation.
 *
 * Une rubrique à la fois, donc, choisie dans une colonne qui reste visible :
 * on voit où l'on est et ce qui existe à côté, sans quitter l'écran ni
 * ajouter un aller-retour pour baisser le volume.
 */
export interface Rubrique {
  id: string;
  label: string;
  icone: string;
  /** Ce que la rubrique contient, annoncé sous son nom. */
  quoi: string;
}

export const RUBRIQUES = [
  { id: "audio", label: "Audio", icone: "🔊", quoi: "musique · bruitages" },
  { id: "apparence", label: "Apparence", icone: "🎨", quoi: "fond · couleurs · décor" },
  { id: "animations", label: "Animations", icone: "✨", quoi: "mouvement · saignée" },
  { id: "affichage", label: "Affichage", icone: "🖥️", quoi: "plein écran · taille du texte · langue" },
  { id: "manette", label: "Manette", icone: "🎮", quoi: "boutons · diagnostic" },
  { id: "clavier", label: "Clavier", icone: "💻", quoi: "raccourcis" },
  { id: "profil", label: "Profil", icone: "🙂", quoi: "figure · compte" },
] as const satisfies readonly Rubrique[];

export type RubriqueId = (typeof RUBRIQUES)[number]["id"];

/**
 * La rubrique d'arrivée : le son.
 *
 * C'est le réglage qu'on vient changer le plus souvent — et celui qui, s'il
 * demandait un geste de plus, ferait regretter le rangement.
 */
export const RUBRIQUE_PAR_DEFAUT: RubriqueId = "audio";
