/**
 * L'allure d'un coureur, sur la course des temps de réponse du projecteur.
 *
 * Les cinq allures vivent en CSS (`duel-allure-*` dans app/globals.css) : l'un
 * part en trombe et s'essouffle, l'autre traîne et revient. Elles existent pour
 * le suspense — à vitesse égale le meneur ne changerait jamais, et une course
 * dont on connaît l'issue au premier cinquième n'est pas une course.
 *
 * Le tirage est déterministe, et c'est la seule chose qui compte ici : le
 * projecteur tourne sur deux écrans à la fois, se met en pause, se rejoue. Un
 * tirage au hasard donnerait deux courses différentes aux deux joueurs, et une
 * autre à chaque retour en arrière.
 */

export const ALLURES = ["elan", "sprint", "acoups", "sursaut", "traine"] as const;
export type Allure = (typeof ALLURES)[number];

export function allureDe(graine: string): Allure {
  let h = 0;
  for (let i = 0; i < graine.length; i++) h = (h * 31 + graine.charCodeAt(i)) | 0;
  return ALLURES[Math.abs(h) % ALLURES.length];
}
