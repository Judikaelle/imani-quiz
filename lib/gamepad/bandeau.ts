/**
 * Le bandeau qui dit où en est la manette.
 *
 * « Manette déconnectée » ne restait que deux secondes et demie. Une manette
 * qui se coupe en pleine question — batterie, Bluetooth — laisse pourtant la
 * personne sans moyen de jouer, pendant que le chrono et la saignée courent ;
 * un coup d'œil ailleurs, et l'on ne savait plus pourquoi plus rien ne
 * répondait. Il reste donc affiché tant que la manette manque, et s'en va
 * quand elle revient — ou quand la personne passe au clavier ou à la souris :
 * elle a compris, et le garder serait du bruit. Audit d'accessibilité du
 * 20 novembre 2026.
 *
 * Suspendre la question, en solo, reste à décider : c'est une règle du jeu,
 * pas un défaut d'affichage.
 *
 * Pur, sans écran : importable d'un test.
 */
export type Bandeau = "aucun" | "detectee" | "deconnectee";

export type EvenementDuBandeau =
  /** La manette vient de s'allumer. */
  | "branchee"
  /** Elle s'est tue. */
  | "debranchee"
  /** Le temps d'affichage d'un bandeau passager est écoulé. */
  | "delai"
  /** Un geste au clavier, à la souris ou au doigt. */
  | "autre-geste";

export function bandeauSuivant(bandeau: Bandeau, evenement: EvenementDuBandeau): Bandeau {
  switch (evenement) {
    case "branchee":
      return "detectee";
    case "debranchee":
      return "deconnectee";
    case "delai":
      return bandeau === "detectee" ? "aucun" : bandeau;
    case "autre-geste":
      return bandeau === "deconnectee" ? "aucun" : bandeau;
  }
}
