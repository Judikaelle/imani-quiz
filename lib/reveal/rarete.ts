/**
 * La rareté d'un sticker, tirée comme une carte à collectionner.
 *
 * La plupart des stickers sortent en bronze ; quelques-uns en argent ou en
 * or, et de loin en loin un shiny, irisé. C'est le petit frisson d'un booster
 * qu'on ouvre, posé sur les annonces du projecteur — et, depuis le
 * 30 octobre 2026, ce qui remplit l'album (lib/album/).
 *
 * LES NOMS ONT CHANGÉ, PAS LES IDENTIFIANTS. Commune, foil, holographique et
 * légendaire sont devenus bronze, argent, or et shiny (Pierre, le
 * 30 octobre 2026 : une échelle que tout le monde lit, là où « foil » et
 * « holo » étaient du jargon de cartes). Les identifiants restent ceux
 * d'avant : ils sont écrits dans les réglages du Banc et dans les classes de
 * la feuille de style, et les renommer n'aurait rien changé à l'écran.
 *
 * Le tirage n'est pas `Math.random()` : les deux joueurs regardent le même
 * projecteur sur deux écrans, et un sticker légendaire chez l'un et commun
 * chez l'autre serait pire que pas de rareté du tout. Il vient donc d'une
 * graine qu'ils partagent — la question et le titre du sticker — et il ne
 * change pas d'un rendu à l'autre.
 */
export type Rarete = "commune" | "foil" | "holo" | "legendaire";

/** Au Banc, on force une rareté pour la régler ; en partie, c'est le tirage. */
export type ChoixDeRarete = "aleatoire" | Rarete;

export interface DefinitionDeRarete {
  id: Rarete;
  /** Comme le Banc et le sticker la nomment. */
  nom: string;
  /** Sa part des tirages, entre 0 et 1. */
  chance: number;
  /** Le symbole au coin du sticker, comme celui d'une carte. Vide pour la commune. */
  marque: string;
}

/** De la plus rare à la plus courante : le tirage les parcourt dans cet ordre. */
export const RARETES: readonly DefinitionDeRarete[] = [
  { id: "legendaire", nom: "shiny", chance: 0.03, marque: "★" },
  { id: "holo", nom: "or", chance: 0.1, marque: "◆◆" },
  { id: "foil", nom: "argent", chance: 0.17, marque: "◆" },
  { id: "commune", nom: "bronze", chance: 0.7, marque: "" },
];

const IDS = new Set<string>(RARETES.map((r) => r.id));

export function estUneRarete(valeur: unknown): valeur is Rarete {
  return typeof valeur === "string" && IDS.has(valeur);
}

export function estUnChoixDeRarete(valeur: unknown): valeur is ChoixDeRarete {
  return valeur === "aleatoire" || estUneRarete(valeur);
}

/**
 * Un nombre dans [0, 1), toujours le même pour la même chaîne.
 *
 * FNV-1a, puis un brassage final : sans lui, deux graines qui ne diffèrent que
 * par leur dernière lettre donnent des nombres voisins, et les stickers d'une
 * même question sortiraient souvent de la même rareté.
 */
export function tirage(graine: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < graine.length; i++) {
    h ^= graine.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 0x1_0000_0000;
}

/** La rareté que cette graine fait sortir. */
export function rareteDe(graine: string): Rarete {
  const x = tirage(graine);
  let cumul = 0;
  for (const r of RARETES) {
    cumul += r.chance;
    if (x < cumul) return r.id;
  }
  return "commune";
}

/** Ce que le choix du profil donne pour ce sticker-là. */
export function rareteDuSticker(choix: ChoixDeRarete, graine: string): Rarete {
  return choix === "aleatoire" ? rareteDe(graine) : choix;
}

export function definitionDe(rarete: Rarete): DefinitionDeRarete {
  return RARETES.find((r) => r.id === rarete) ?? RARETES[RARETES.length - 1];
}
