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
export const ARRIVEES = [
  { id: "pose", nom: "Posé", quoi: "Un peu grand et penché, puis plaqué à sa place, comme un sticker pressé du pouce." },
  { id: "fondu", nom: "Fondu montant", quoi: "Il apparaît en montant de quelques pixels." },
  { id: "glisse", nom: "Glissé", quoi: "Il glisse depuis la gauche et s'arrête net." },
  { id: "zoom", nom: "Zoom doux", quoi: "Il grandit un peu en apparaissant." },
  { id: "tampon", nom: "Coup de tampon", quoi: "Il tombe de haut, penché, et s'écrase à plat d'un coup." },
  { id: "bascule", nom: "Bascule", quoi: "Il pivote depuis le côté, comme une carte qu'on pose." },
  { id: "aucune", nom: "Aucune", quoi: "Tout est là, tout de suite." },
] as const;

export type Arrivee = (typeof ARRIVEES)[number]["id"];

export const ARRIVEE_PAR_DEFAUT: Arrivee = "pose";

export function estArrivee(valeur: unknown): valeur is Arrivee {
  return typeof valeur === "string" && ARRIVEES.some((a) => a.id === valeur);
}

/** L'attribut posé sur <html> — `html[data-arrivee="…"]` choisit l'animation en CSS. */
export const ATTRIBUT_ARRIVEE = "data-arrivee";
