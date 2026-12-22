/**
 * Le téléphone qui sert de manette, devant une télé (lib/multi/ecran-tele.ts),
 * vibre un peu : on joue sans regarder son écran, les yeux sur la télé, et un
 * geste sans retour au doigt ne se sent pas parti.
 *
 * Android le fait ; Safari sur iPhone n'a pas `navigator.vibrate`, et rien ne
 * se passe — sans erreur, c'est voulu.
 */

/** Les moments où la manette peut vibrer. */
export type MomentDeVibration = "reponse" | "confiance" | "juste" | "faux";

/**
 * Le motif de chaque moment, à la façon de `navigator.vibrate` : une durée en
 * millisecondes, ou une suite vibre / pause / vibre… ; `null` pour ne rien
 * faire.
 */
export function motifDeVibration(moment: MomentDeVibration): number | number[] | null {
  // TODO(human)
  void moment;
  return null;
}

/** Vibre, si le téléphone sait le faire et si le moment a un motif. */
export function vibrer(moment: MomentDeVibration): void {
  const motif = motifDeVibration(moment);
  if (motif === null || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(motif);
  } catch {
    // Un navigateur qui refuse (geste pas encore fait, réglage système) : tant pis, sans bruit.
  }
}
