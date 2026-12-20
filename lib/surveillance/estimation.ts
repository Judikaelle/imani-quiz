/**
 * Ce que le jeu coûte en appels Vercel, estimé d'après ce qu'il enregistre.
 *
 * Vercel ne garde l'historique de ses compteurs qu'avec une option payante
 * (mesure du 2 décembre 2026) : sans elle, on ne voit que la dernière
 * demi-heure. On reconstruit donc la consommation à partir des parties et des
 * séances, avec la cadence de chaque mode. C'est une estimation : le tableau
 * de bord de Vercel fait foi.
 *
 * Depuis la 0.92.1, un relevé de partie ne passe plus par le proxy : il compte
 * un appel, et non deux.
 */

/** Les appels de fonction de l'offre gratuite, par mois — la seule limite qu'on sache estimer d'ici. */
export const QUOTA_GRATUIT = { appels: 1_000_000 } as const;

/**
 * Les autres limites de l'offre gratuite qui concernent le jeu, relevées le
 * 20 décembre 2026 sur vercel.com/docs/plans/hobby et /docs/limits. Vercel ne
 * donne pas leur consommation : `vercel usage` ne répond pas sur cette offre,
 * et ses mesures s'arrêtent aux trente dernières minutes.
 */
export const LIMITES_GRATUITES: readonly { quoi: string; limite: string; note?: string }[] = [
  { quoi: "Calcul actif", limite: "4 h par mois", note: "La première à surveiller : au-delà de 14 ms par appel en moyenne, elle s’épuise avant le million d’appels." },
  { quoi: "Mémoire réservée", limite: "360 Go-h par mois" },
  { quoi: "Requêtes au réseau de diffusion", limite: "1 M par mois", note: "Pages, images et sons compris." },
  { quoi: "Transfert vers les navigateurs", limite: "100 Go par mois" },
  { quoi: "Transfert des fonctions", limite: "10 Go par mois" },
  { quoi: "Déploiements", limite: "100 par jour" },
  { quoi: "Durée d’une fonction", limite: "300 s" },
  { quoi: "Journaux du serveur", limite: "gardés 1 h" },
];

/** La page de Vercel où se lit la vraie consommation. */
export const CONSOMMATION_CHEZ_VERCEL = "https://vercel.com/judikaelles-projects/~/usage";

/** Le temps de lecture d'un énoncé, en moyenne, et la respiration entre deux questions. */
const LECTURE_S = 6;
const ENTRE_DEUX_S = 3;
/** Le projecteur, par question : les figures, le verdict, le classement. */
const PROJECTEUR_PAR_QUESTION_S = 12;
/** Ouvrir le salon, la page de la partie, les gestes : ce qui n'est pas un relevé. */
const NAVIGATION = 30;

export interface PartieAEstimer {
  mode: "classique" | "royale";
  /** Les humains seulement : les bots ne relèvent rien. */
  humains: number;
  questions: number;
  chronoSecondes: number;
}

/**
 * Les appels d'une partie, tous humains confondus.
 *
 * Classique : un relevé par seconde et par humain, du salon au classement —
 * jeu et projecteur compris. Royale : deux requêtes par question et par
 * joueur, aux charnières (e2e/royale.spec.ts le mesure), plus le salon.
 */
export function appelsDUnePartie(p: PartieAEstimer): number {
  if (p.humains <= 0) return 0;
  if (p.mode === "royale") return p.humains * (2 * p.questions + NAVIGATION);
  const dureeS = p.questions * (p.chronoSecondes + LECTURE_S + ENTRE_DEUX_S + PROJECTEUR_PAR_QUESTION_S);
  return p.humains * (dureeS + NAVIGATION);
}

/** Une séance d'Entraînement : pas de relevé continu, quatre gestes par question (choix, certitude, suivante, relecture). */
export function appelsDUneSeance(questions: number): number {
  return questions * 4 + 10;
}

/** Le mois entier, au rythme des jours déjà écoulés. */
export function projectionDuMois(jusquIci: number, jourDuMois: number, joursDansLeMois: number): number {
  if (jourDuMois <= 0) return jusquIci;
  return Math.round((jusquIci / jourDuMois) * joursDansLeMois);
}
