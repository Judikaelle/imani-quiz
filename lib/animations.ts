import type { PassageId } from "@/lib/multi/passages";

/**
 * Les animations au choix : le passage du Battle Royale et la saignée.
 *
 * Deux réglages d'APPAREIL, comme le volume : aucun ne change ce qui se passe
 * dans la partie, seulement ce qu'on en voit. Le passage bascule au même
 * instant quel que soit son habit (lib/multi/passages.ts), et la saignée
 * coûte les mêmes points quelle que soit la façon de la montrer.
 *
 * Les défauts sont ceux que recommandaient les maquettes du 29 septembre
 * 2026 : le rideau pour le passage — le plus théâtral, là où il se passe
 * quelque chose —, et pour la saignée le compteur et la vignette en Duel et en
 * Multijoueur, les pièces à l'Entraînement, où le score est à l'écran.
 */

export const PASSAGES: readonly { id: PassageId; nom: string; quoi: string }[] = [
  {
    id: "rideau",
    nom: "Le rideau",
    quoi: "Deux pans de velours se ferment sur « Royale », puis se rouvrent. Le plus théâtral.",
  },
  {
    id: "voile",
    nom: "Le voile",
    quoi: "Un pan doré monte du bas, tient fermé sur « Royale », repart par le haut.",
  },
  {
    id: "iris",
    nom: "L’iris",
    quoi: "Un cercle se referme sur ta figure, puis se rouvre sur l’écran suivant.",
  },
  {
    id: "travelling",
    nom: "Le travelling",
    quoi: "Un fondu enchaîné : l’écran recule et se brouille pendant que le suivant se précise.",
  },
];

export const PASSAGE_PAR_DEFAUT: PassageId = "rideau";

export const estPassage = (valeur: unknown): valeur is PassageId =>
  typeof valeur === "string" && PASSAGES.some((p) => p.id === valeur);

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
