/**
 * La taille d'un texte, décidée par sa longueur.
 *
 * Le corpus mêle des réponses d'un mot et des définitions de deux cents
 * caractères. Écrites au même corps, les secondes débordaient de leur carte ou
 * la remplissaient entièrement, jusqu'à pousser le reste de l'écran hors du
 * cadre — et la police d'affichage, très large, n'arrangeait rien.
 *
 * On ne tronque pas : une réponse coupée ne se vérifie plus, et c'est
 * précisément ce qu'on vient lire. On rapetisse.
 *
 * Les paliers sont donnés du plus grand au plus petit ; le premier dont la
 * longueur suffit gagne. Écrits en classes Tailwind plutôt qu'en pixels
 * calculés : le rendu reste celui du reste de l'écran, et une taille reste
 * lisible sur un téléphone comme sur un projecteur.
 */
export type Palier = readonly [longueurMax: number, classe: string];

export function taillePour(texte: string, paliers: readonly Palier[], parDefaut: string): string {
  const n = texte.trim().length;
  for (const [max, classe] of paliers) {
    if (n <= max) return classe;
  }
  return parDefaut;
}

/**
 * La bonne réponse, au centre du projecteur.
 *
 * Au-delà de quarante caractères, la police d'affichage est abandonnée : ses
 * lettres sont deux fois plus larges qu'une romaine, et une définition
 * complète y devient un mur illisible avant même d'être trop grande.
 */
export function styleDeBonneReponse(texte: string): string {
  const court = texte.trim().length <= 40;
  const taille = taillePour(
    texte,
    [
      [18, "text-3xl"],
      [40, "text-2xl"],
      [90, "text-xl"],
      [160, "text-lg"],
    ],
    "text-base",
  );
  return `${court ? "candy-title" : "font-black leading-snug"} ${taille}`;
}

/** La réponse d'un joueur, dans sa capsule. */
export function tailleDeCapsule(texte: string): string {
  return taillePour(
    texte,
    [
      [28, "text-lg"],
      [70, "text-base"],
      [140, "text-sm"],
    ],
    "text-xs",
  );
}

/** L'énoncé d'une question, pendant la partie. */
export function tailleDEnonce(texte: string): string {
  return taillePour(
    texte,
    [
      // Un cran de moins sur un téléphone (Tony, 22 décembre 2026) : devant
      // une télé, la question se lit en grand sur la télé, et le téléphone
      // doit montrer les quatre propositions et la confiance sans défiler.
      [70, "text-xl sm:text-3xl"],
      [140, "text-lg sm:text-2xl"],
      [220, "text-base sm:text-xl"],
    ],
    "text-sm sm:text-lg",
  );
}

/**
 * L'énoncé au PROJECTEUR, en rem plutôt qu'en classe.
 *
 * Le projecteur multiplie cette taille par le réglage du Banc
 * (`apparence.enonceTexte`) : une classe Tailwind posée sur le paragraphe
 * reprendrait la main sur cette multiplication, et le curseur ne servirait
 * plus à rien.
 *
 * 1,5 rem est la valeur que les énoncés moyens avaient : le rendu courant ne
 * bouge pas, seules les questions fleuves rapetissent au lieu d'être coupées.
 */
export function remDEnonce(texte: string): number {
  const n = texte.trim().length;
  for (const [max, rem] of [
    [70, 2],
    [140, 1.5],
    [220, 1.2],
  ] as const) {
    if (n <= max) return rem;
  }
  return 1;
}

/** Une proposition, dans la grille de réponses. */
export function tailleDeProposition(texte: string): string {
  return taillePour(
    texte,
    [
      [40, "text-lg max-sm:text-base"],
      [90, "text-base max-sm:text-sm"],
    ],
    "text-sm max-sm:text-[calc(0.8rem*var(--echelle-texte,1))] max-sm:leading-snug",
  );
}
