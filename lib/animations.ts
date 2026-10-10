/**
 * Les animations au choix : l'habit de la saignée.
 *
 * Un réglage d'APPAREIL, comme le volume : il ne change pas ce qui se passe
 * dans la partie, seulement ce qu'on en voit — la saignée coûte les mêmes
 * points quelle que soit la façon de la montrer. Le défaut est celui des
 * maquettes : le compteur et la vignette en Duel et en Multijoueur, les pièces
 * à l'Entraînement, où le score est à l'écran.
 *
 * Le passage du Battle Royale se choisissait ici aussi — voile, rideau,
 * travelling, iris. Depuis le 10 octobre 2026, ce sont deux volets jaunes
 * sans mot, le vertical vers la réponse et l'horizontal vers la question
 * suivante, pour tout le monde (lib/multi/passages.ts).
 */

export const SAIGNEES = [
  {
    id: "recommandee",
    nom: "Recommandée",
    quoi: "Le compteur et la vignette en Duel et en Multijoueur ; les pièces à l’Entraînement, où le score est à l’écran.",
  },
  {
    id: "compteur-vignette",
    nom: "Compteur + vignette",
    quoi: "Le compteur dit combien et quand, la vignette dit que ça continue — partout.",
  },
  {
    id: "compteur",
    nom: "Le compteur",
    quoi: "Un badge rouge porte la perte ; son anneau se remplit jusqu’au tic suivant.",
  },
  {
    id: "vignette",
    nom: "La vignette",
    quoi: "Les bords de l’écran rougissent et se resserrent, avec un battement à chaque tic.",
  },
  {
    id: "barre",
    nom: "La barre qui saigne",
    quoi: "La barre du chrono se remplit de rouge sombre, et chaque tic en détache une goutte.",
  },
  {
    id: "pieces",
    nom: "Les pièces",
    quoi: "Les points s’envolent du score, pièce par pièce. Là où le score est caché, le compteur.",
  },
  {
    id: "texte",
    nom: "Texte seul",
    quoi: "La phrase sous les propositions, sans rien qui bouge.",
  },
] as const;

export type SaigneeId = (typeof SAIGNEES)[number]["id"];

export const SAIGNEE_PAR_DEFAUT: SaigneeId = "recommandee";

export const estSaignee = (valeur: unknown): valeur is SaigneeId =>
  typeof valeur === "string" && SAIGNEES.some((s) => s.id === valeur);

/** Ce que la saignée montre à l'écran, en plus de la phrase qui la chiffre — qui reste toujours. */
export interface CouchesDeSaignee {
  badge: boolean;
  vignette: boolean;
  barre: boolean;
  pieces: boolean;
}

/**
 * Les couches à peindre, pour ce réglage et cet écran.
 *
 * `scoreVisible` distingue l'Entraînement, où le score est à l'écran, du Duel
 * et du Multijoueur, où il reste caché jusqu'à la fin : les pièces n'y ont
 * pas de point de départ, et le réglage qui les demande y montre le compteur.
 */
export function couchesDeSaignee(choix: SaigneeId, scoreVisible: boolean): CouchesDeSaignee {
  const rien: CouchesDeSaignee = { badge: false, vignette: false, barre: false, pieces: false };
  switch (choix) {
    case "recommandee":
      return scoreVisible ? { ...rien, pieces: true } : { ...rien, badge: true, vignette: true };
    case "compteur-vignette":
      return { ...rien, badge: true, vignette: true };
    case "compteur":
      return { ...rien, badge: true };
    case "vignette":
      return { ...rien, vignette: true };
    case "barre":
      return { ...rien, barre: true };
    case "pieces":
      return scoreVisible ? { ...rien, pieces: true } : { ...rien, badge: true };
    case "texte":
      return rien;
  }
}
