/**
 * Où poser le focus quand une étape de la question arrive, au clavier.
 *
 * La manette le faisait seule : sa boucle reprend le curseur dès qu'il est
 * perdu, et le pose sur la cible d'entrée (`data-gamepad-default`). Mais
 * seulement en mode manette (lib/gamepad/use-gamepad-navigation.ts). Au
 * clavier, rien : le bloc de la question se remontait, le bouton qui avait le
 * focus disparaissait, et le focus tombait sur <body>. Il fallait des Tab
 * pour atteindre les propositions — pendant que le chrono courait, puis que
 * la saignée coûtait des points. Relevé par l'audit d'accessibilité du
 * 14 novembre 2026, une trouvaille forte et une moyenne.
 *
 * La royale n'est pas concernée : elle a son propre schéma au clavier, voulu
 * (lib/gamepad/clavier.ts) — la première Entrée y pose le curseur, la seconde
 * répond. Y poser le focus d'office ferait répondre la première.
 *
 * Une décision pure : le crochet lit le document, puis lui demande quoi faire.
 */

export type OuEstLeFocus = "perdu" | "proposition" | "certitude" | "ailleurs";
export type Etape = "propositions" | "certitude";

/** Ce que le crochet sait de l'élément qui a le focus. */
export interface ElementFocalise {
  tag: string;
  testid?: string;
}

export function ouEstLeFocus(el: ElementFocalise | null): OuEstLeFocus {
  if (!el || el.tag === "BODY" || el.tag === "MAIN") return "perdu";
  if (el.testid === "proposition") return "proposition";
  if (el.testid === "certitude") return "certitude";
  return "ailleurs";
}

/**
 * Faut-il poser le focus sur la cible d'entrée de cette étape ?
 *
 * Oui quand il est perdu. Oui aussi quand la certitude arrive et qu'il est
 * resté sur la proposition choisie : c'est la certitude qui arrête le chrono.
 * Jamais quand la personne l'a posé ailleurs — c'est un choix.
 */
export function doitPoserLeFocus(etape: Etape, ou: OuEstLeFocus): boolean {
  if (ou === "perdu") return true;
  return etape === "certitude" && ou === "proposition";
}
