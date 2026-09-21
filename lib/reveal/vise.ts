import type { CleDeTemps } from "@/lib/duel/reveal-script";
import type { ReglageStickers } from "@/lib/reveal/reglage";

/**
 * Ce qu'un réglage survolé va changer.
 *
 * Le Banc pose douze curseurs les uns sous les autres, et « la révélation » ne
 * dit pas où elle se trouve sur la scène. Survoler un curseur désigne donc ce
 * qu'il touche — c'est ce qui fait la différence entre régler et tâtonner.
 *
 * Au survol ET au focus : à la manette, le curseur du navigateur donne le
 * focus sans jamais survoler quoi que ce soit (voir lib/gamepad/), et l'outil
 * serait muet pour qui règle une manette en main.
 */
export type Vise =
  | { quoi: "temps"; cle: CleDeTemps }
  | { quoi: "stickers"; cle: keyof ReglageStickers }
  | { quoi: "macaron"; id: string }
  | null;

/**
 * Ce qui désigne — la même signature que le poseur d'état de React.
 *
 * Il ne prenait qu'une valeur, et un départ ne pouvait donc qu'effacer : voir
 * {@link apresAvoirQuitte}, et la course entre l'arrivée sur un élément et le
 * départ de l'autre qu'un simple « rien » perdait.
 */
export type DesignateurDeVise = (v: Vise | ((actuel: Vise) => Vise)) => void;

/** Les blocs de la scène qu'un réglage peut désigner. */
export type BlocDeScene = "stickers" | "macarons" | "enonce" | "reponse" | "colonnes" | "capsule" | "tableau" | "decompte" | "frise" | "courbe" | "cahier";

/**
 * Le bloc de la scène qu'un réglage touche, s'il en touche un.
 *
 * Tous n'en touchent pas — les temps d'un scénario qu'on ne regarde pas, par
 * exemple. Ceux-là ne sont surlignés que dans la piste.
 *
 * Pure et à part du rendu : c'est une correspondance qu'on veut pouvoir
 * vérifier, et qu'un test tient à jour quand un temps s'ajoute.
 */
export function blocVise(vise: Vise): BlocDeScene | null {
  if (!vise) return null;
  if (vise.quoi === "macaron") return null;

  if (vise.quoi === "stickers") {
    // La fenêtre d'un sticker se juge sur lui ; la frappe, sur l'énoncé.
    return vise.cle === "fenetreMs" ? "stickers" : "enonce";
  }

  switch (vise.cle) {
    case "question":
      return "enonce";
    case "dernierAppel":
      return "stickers";
    // Le décompte, et non le tableau : ces temps font courir l'addition, et
    // c'est le panneau qui la porte. Le tableau bouge à son rythme, mais il
    // suit — désigner ce qui suit plutôt que ce qui mène envoyait chercher le
    // réglage du mauvais côté.
    case "points":
      return "decompte";
    // Les annonces, les réponses et le verdict se jouent tous dans les deux
    // colonnes des joueurs : c'est le même bloc qu'on regarde bouger, quel que
    // soit celui de ses temps qu'on règle.
    case "mise":
    case "misesEnsemble":
    case "reponse":
    case "reponsesEnsemble":
    case "verdict":
      return "colonnes";
    case "frise":
      return "frise";
    // Les deux courbes sont le MÊME bloc à l'écran : l'une ferme la dernière
    // question, l'autre surgit au milieu d'un dépassement, mais c'est le même
    // graphique qu'on regarde et qu'on déplace.
    case "courbe":
    case "courbeDepassement":
      return "courbe";
    default:
      return null;
  }
}

/**
 * Le réglage à désigner quand c'est L'ÉLÉMENT qu'on survole.
 *
 * L'inverse de {@link blocVise}, et il fallait les deux : on cherche un
 * réglage de deux façons. Soit on descend la liste des curseurs en se
 * demandant ce que chacun touche — c'est `blocVise`. Soit on regarde la scène,
 * on trouve que l'énoncé traîne, et on veut savoir quel curseur le raccourcit.
 * Sans ce sens-là il fallait tous les survoler jusqu'à tomber sur le bon.
 *
 * `clesDuScenario` est la liste des temps que le scénario affiché emploie
 * vraiment : on rend le sien plutôt qu'un temps générique qui ne changerait
 * rien à ce qu'on a sous les yeux. « Le pari perdu » a son propre décompte,
 * et c'est celui-là qu'il faut désigner.
 */
export function reglagePourBloc(bloc: BlocDeScene, clesDuScenario: readonly CleDeTemps[]): Vise {
  const sienne = clesDuScenario.find((cle) => blocVise({ quoi: "temps", cle }) === bloc);
  if (sienne) return { quoi: "temps", cle: sienne };
  // Le sticker n'a pas toujours son temps — « Dernière question ! » n'existe
  // que sur la dernière. Sa fenêtre d'affichage, elle, vaut toujours.
  return bloc === "stickers" ? { quoi: "stickers", cle: "fenetreMs" } : null;
}

/** Ce temps de la piste est-il celui qu'on survole ? */
export function tempsVise(vise: Vise, cle: CleDeTemps): boolean {
  return vise?.quoi === "temps" && vise.cle === cle;
}

/** Ce curseur du panneau est-il celui qu'on survole ? Compare les deux formes de cible. */
export function memeCible(a: Vise, b: Vise): boolean {
  if (!a || !b || a.quoi !== b.quoi) return false;
  if (a.quoi === "macaron") return b.quoi === "macaron" && a.id === b.id;
  return "cle" in b && a.cle === b.cle;
}

/**
 * Ce que devient la désignation quand la souris QUITTE `cible`.
 *
 * Elle redevenait « rien » sans autre forme de procès, et c'est une course
 * perdue d'avance : passer d'un curseur à la scène envoie deux gestes, une
 * arrivée et un départ, et les deux navigateurs ne les envoient pas dans le
 * même ordre. Firefox annonce l'arrivée sur le nouvel élément AVANT le départ
 * de l'ancien — le départ effaçait donc ce que l'arrivée venait de poser, et
 * le bloc survolé ne désignait plus rien. Chromium fait l'inverse, et ne
 * montrait rien.
 *
 * Un départ ne défait donc que SA PROPRE désignation. Si quelqu'un d'autre a
 * pris la main entre-temps, on lui laisse.
 */
export function apresAvoirQuitte(actuel: Vise, cible: Vise): Vise {
  // Un élément qui n'avait rien désigné n'a rien à effacer.
  if (!cible) return actuel;
  return memeCible(actuel, cible) ? null : actuel;
}

/** Ce macaron est-il celui qu'on survole ? */
export function macaronVise(vise: Vise, id: string): boolean {
  return vise?.quoi === "macaron" && vise.id === id;
}

/** La classe à poser, ou rien — pour éviter un `className` à rallonge dans le JSX. */
export const marque = (actif: boolean, classe = "banc-vise") => (actif ? ` ${classe}` : "");
