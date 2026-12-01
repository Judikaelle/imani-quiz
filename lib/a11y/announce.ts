/**
 * Ce qu'il faut dire à voix haute pendant qu'une question tourne.
 *
 * Le temps restant n'est qu'une barre qui se vide : lisible d'un coup d'œil,
 * invisible autrement. Annoncer chaque seconde noierait le reste — la
 * question, les propositions — sous un décompte continu ; on ne parle donc
 * qu'aux moments qui changent une décision.
 */
import { type Dictionnaire, fr } from "@/lib/i18n/fr";

export const SEUILS = [10, 5] as const;

/**
 * La fin du chrono, quand la question reste ouverte.
 *
 * « TEMPS ÉCOULÉ. » DISAIT LE CONTRAIRE DE CE QUI SE PASSAIT. En Entraînement
 * et en Multijoueur, la question ne se ferme pas à zéro : elle reste ouverte
 * pendant la grâce, et la saignée prélève des points toutes les trois
 * secondes. La barre le montre, le badge aussi — mais à l'oreille, on
 * entendait « Temps écoulé. » puis plus rien, et l'on croyait avoir fini.
 * Relevé indépendamment par trois dimensions de l'audit d'accessibilité du
 * 14 novembre 2026 : le temps, les lecteurs d'écran, la langue.
 *
 * Elle se dit UNE fois. Chiffrer chaque prélèvement couvrirait les
 * propositions qu'on est peut-être encore en train d'écouter.
 */
// Le texte lui-même vit dans le dictionnaire (annonces.finAvecSaignee).

/**
 * L'annonce due pour ce nombre de secondes restantes, ou null s'il n'y a rien
 * à dire. Les secondes sont arrondies vers le haut : « 10 secondes » se dit
 * pendant qu'il en reste encore un peu plus de neuf, pas après.
 *
 * `saignee` est obligatoire, et sans valeur par défaut : c'est l'oubli de
 * cette distinction qui faisait mentir l'annonce. La Battle Royale n'a pas de
 * saignée, et là, « Temps écoulé. » est vrai — la question est finie.
 */
export function timeAnnouncement(
  secondsLeft: number,
  { saignee }: { saignee: boolean },
  t: Dictionnaire = fr,
): string | null {
  if (secondsLeft <= 0) return saignee ? t.annonces.finAvecSaignee : t.annonces.tempsEcoule;
  for (const seuil of SEUILS) {
    if (secondsLeft === seuil) return t.annonces.secondes(seuil);
  }
  return null;
}

/**
 * Ce que dit la barre de temps à qui l'interroge au lecteur d'écran.
 *
 * Elle disait « 0 seconde » pendant toute la saignée, sur une question
 * toujours ouverte — le même malentendu que « Temps écoulé. », par un autre
 * canal. Et elle continuait de décompter après l'engagement, quand la barre
 * est figée à l'écran : on entendait « 3 secondes » sur une réponse déjà
 * donnée. L'Entraînement, lui, n'avait pas de texte du tout, et le lecteur
 * lisait le nombre nu.
 *
 * Contrairement à l'annonce, ce texte n'est pas dit tout seul : on l'entend
 * quand on va sur la barre. Il peut donc dire l'état à chaque instant.
 */
export function texteDuChrono(
  secondes: number,
  { saignee, engage }: { saignee: boolean; engage: boolean },
  t: Dictionnaire = fr,
): string {
  if (engage) return t.annonces.chronoEngage;
  if (secondes > 0) return t.annonces.chronoSecondes(secondes);
  return saignee ? t.annonces.chronoEcouleOuvert : t.annonces.chronoEcoule;
}
