import type { CleDeTemps } from "@/lib/duel/reveal-script";
import type { ReglageCartons } from "@/lib/reveal/reglage";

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
  | { quoi: "carton"; cle: keyof ReglageCartons }
  | { quoi: "macaron"; id: string }
  | null;

/** Les blocs de la scène qu'un réglage peut désigner. */
export type BlocDeScene = "carton" | "enonce" | "colonnes" | "tableau";

/**
 * Le bloc de la scène qu'un réglage touche, s'il en touche un.
 *
 * Tous n'en touchent pas : la frise et la courbe ont leur temps dans la piste
 * mais aucune place sur cette scène réduite — elles ne sont alors surlignées
 * que dans la piste, ce qui est déjà l'essentiel de ce qu'on règle.
 *
 * Pure et à part du rendu : c'est une correspondance qu'on veut pouvoir
 * vérifier, et qu'un test tient à jour quand un temps s'ajoute.
 */
export function blocVise(vise: Vise): BlocDeScene | null {
  if (!vise) return null;
  if (vise.quoi === "macaron") return null;

  if (vise.quoi === "carton") {
    // La fenêtre d'un carton se juge sur le carton ; la frappe, sur l'énoncé.
    return vise.cle === "fenetreMs" ? "carton" : "enonce";
  }

  switch (vise.cle) {
    case "question":
      return "enonce";
    case "dernierAppel":
      return "carton";
    case "points":
    case "pariPerdu.points":
    case "extremes.points":
      return "tableau";
    case "revelation":
    case "pariPerdu.miseDuHardi":
    case "pariPerdu.reponseDuHardi":
    case "pariPerdu.verdict":
    case "pariPerdu.lAutreJoueur":
    case "extremes.premiereMise":
    case "extremes.secondeMise":
    case "extremes.reponses":
    case "extremes.verdict":
      return "colonnes";
    // La frise et les deux courbes n'ont pas de bloc sur la scène du Banc.
    default:
      return null;
  }
}

/** Ce temps de la piste est-il celui qu'on survole ? */
export function tempsVise(vise: Vise, cle: CleDeTemps): boolean {
  return vise?.quoi === "temps" && vise.cle === cle;
}

/** Ce macaron est-il celui qu'on survole ? */
export function macaronVise(vise: Vise, id: string): boolean {
  return vise?.quoi === "macaron" && vise.id === id;
}

/** La classe à poser, ou rien — pour éviter un `className` à rallonge dans le JSX. */
export const marque = (actif: boolean, classe = "banc-vise") => (actif ? ` ${classe}` : "");
