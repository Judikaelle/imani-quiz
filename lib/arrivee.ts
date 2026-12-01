/**
 * Comment les éléments du jeu arrivent à l'écran — un réglage du joueur.
 *
 * Titres, boutons, cartes de question, propositions, en-têtes de salon : ils
 * arrivaient en rebondissant (`duel-drop`, `duel-boing`), et un menu entier
 * qui rebondit d'un coup se regarde avant de se lire. Ils passent tous par
 * une seule classe, `.ui-arrivee`, dont la forme se choisit dans Options.
 * Le rebond n'est plus au catalogue.
 *
 * Chaque arrivée est une animation `arrivee-<id>` de app/globals.css, écrite
 * avec `translate`, `scale` et `rotate` et jamais `transform` : certains blocs
 * du projecteur sont placés par le profil en `transform`, et l'animation ne
 * doit pas le leur prendre (voir lib/reveal/entrees.ts).
 *
 * Pur, sans DOM : l'écran Options, le script d'avant hydratation et les tests
 * lisent la même liste.
 */
/** Les noms et les descriptions de chaque arrivée sont dans le dictionnaire : `options.arrivees`. */
export const ARRIVEES = [
  { id: "pose" },
  { id: "fondu" },
  { id: "glisse" },
  { id: "zoom" },
  { id: "tampon" },
  { id: "bascule" },
  { id: "aucune" },
] as const;

export type Arrivee = (typeof ARRIVEES)[number]["id"];

export const ARRIVEE_PAR_DEFAUT: Arrivee = "pose";

export function estArrivee(valeur: unknown): valeur is Arrivee {
  return typeof valeur === "string" && ARRIVEES.some((a) => a.id === valeur);
}

/** L'attribut posé sur <html> — `html[data-arrivee="…"]` choisit l'animation en CSS. */
export const ATTRIBUT_ARRIVEE = "data-arrivee";
