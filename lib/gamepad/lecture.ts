/**
 * Lire une manette sans supposer qu'elle suit le mapping standard.
 *
 * `Gamepad.mapping` vaut « standard » quand le navigateur reconnaît le
 * modèle : les boutons sont alors numérotés comme sur une manette Xbox, et la
 * croix directionnelle occupe les boutons 12 à 15. Sous Linux, et
 * particulièrement sous Firefox, beaucoup de manettes arrivent avec un mapping
 * vide : les numéros ne veulent plus rien dire, et la croix se retrouve
 * souvent sur des axes plutôt que sur des boutons.
 *
 * D'où ces lectures élargies. Elles restent des paris raisonnés — c'est le
 * diagnostic de l'écran Options qui permet de les remplacer par des faits,
 * manette en main.
 */
export type Direction = "up" | "down" | "left" | "right";

export interface PadLu {
  mapping: string;
  buttons: readonly { pressed: boolean }[];
  axes: readonly number[];
}

export const DEADZONE = 0.5;

/** Les numéros des boutons enfoncés — ce que le diagnostic affiche, et ce qui prouve qu'on tient cette manette. */
export function boutonsEnfonces(pad: PadLu): number[] {
  const out: number[] = [];
  for (const [i, b] of pad.buttons.entries()) if (b?.pressed) out.push(i);
  return out;
}

/**
 * Un mouvement, quel qu'il soit.
 *
 * Sert à allumer le mode manette : n'importe quel bouton, n'importe quel axe
 * poussé. L'ancienne version n'allumait que sur A, B, Start ou une direction —
 * appuyer sur X ou sur une gâchette ne produisait rien, et la manette
 * paraissait morte alors qu'elle était bien lue.
 */
export function aUneActivite(pad: PadLu): boolean {
  if (boutonsEnfonces(pad).length > 0) return true;
  return lireDirection(pad) !== null;
}

/**
 * Le chapeau (« hat ») d'une manette DirectInput : la croix directionnelle
 * ramenée à un seul axe.
 *
 * Ses huit positions occupent l'intervalle [-1, 1] par pas de 2/7 — sept
 * intervalles pour huit positions, et non huit — en tournant depuis le haut
 * dans le sens des aiguilles. Au repos, la valeur sort de l'intervalle, autour
 * de 3.29 : c'est ce qui la distingue du haut, qui vaut -1.
 */
const POSITIONS_CHAPEAU: Direction[] = [
  "up", // 0° — haut
  "up", // 45° — haut-droite, ramené à la verticale : les menus se lisent en colonne
  "right", // 90°
  "down", // 135°
  "down", // 180°
  "down", // 225°
  "left", // 270°
  "up", // 315°
];

function lireChapeau(valeur: number): Direction | null {
  if (!Number.isFinite(valeur) || valeur < -1.05 || valeur > 1.05) return null;
  const position = Math.round(((valeur + 1) / 2) * 7);
  return POSITIONS_CHAPEAU[Math.min(7, Math.max(0, position))];
}

/** Une paire d'axes lue comme un stick, la verticale étant orientée vers le haut en négatif. */
function lirePaire(x: number | undefined, y: number | undefined): Direction | null {
  if (y !== undefined && y < -DEADZONE) return "up";
  if (y !== undefined && y > DEADZONE) return "down";
  if (x !== undefined && x < -DEADZONE) return "left";
  if (x !== undefined && x > DEADZONE) return "right";
  return null;
}

export function lireDirection(pad: PadLu): Direction | null {
  // Mapping standard : la croix est sur les boutons 12 à 15.
  if (pad.buttons[12]?.pressed) return "up";
  if (pad.buttons[13]?.pressed) return "down";
  if (pad.buttons[14]?.pressed) return "left";
  if (pad.buttons[15]?.pressed) return "right";

  const stick = lirePaire(pad.axes[0], pad.axes[1]);
  if (stick) return stick;

  // Pilote xpad « ancien » : huit axes, la croix sur les deux derniers. Les
  // gâchettes (axes 4 et 5) sont volontairement ignorées — elles reposent à -1
  // sur certaines manettes, ce qui vaudrait une direction permanente.
  if (pad.axes.length === 8) {
    const croix = lirePaire(pad.axes[6], pad.axes[7]);
    if (croix) return croix;
  }

  // DirectInput : un chapeau en dernière position.
  if (pad.axes.length >= 10) {
    const chapeau = lireChapeau(pad.axes[9]);
    if (chapeau) return chapeau;
  }

  return null;
}
