import {
  CONFIDENCE_BONUS_CORRECT,
  CONFIDENCE_BONUS_WRONG,
  DUEL_COMBO_MAX_BONUS,
  DUEL_POINTS_BASE,
  DUEL_POINTS_CORRECT,
  DUEL_SPEED_BONUS,
  saigneePour,
} from "@/lib/duel/scoring";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/**
 * Ce que le tuto raconte, tiré du barème lui-même.
 *
 * Aucun nombre n'est recopié : un tuto qui répète les valeurs à la main
 * devient faux au premier réglage changé, et personne ne s'en aperçoit —
 * c'est le joueur qui découvre l'écart en pleine partie. Tout se lit donc
 * dans lib/duel/scoring.ts, qui est la seule vérité.
 */

export interface LigneDeCertitude {
  value: Confidence;
  emoji: string;
  label: string;
  /** Ce que l'annonce ajoute ou retire quand la réponse est juste. */
  juste: number;
  /** Et quand elle ne l'est pas. */
  faux: number;
}

export function echelleDeCertitude(): LigneDeCertitude[] {
  return CONFIDENCE_OPTIONS.map((o) => ({
    ...o,
    juste: CONFIDENCE_BONUS_CORRECT[o.value],
    faux: CONFIDENCE_BONUS_WRONG[o.value],
  }));
}

/**
 * Le pire des cas d'une annonce : ce que vaut la question quand on se trompe.
 *
 * C'est le chiffre qui manque à l'échelle brute — « −5 » ne dit pas qu'il
 * efface la base entière, et c'est pourtant ce qui rend le cran le plus haut
 * réellement risqué.
 */
export function questionRatee(ligne: LigneDeCertitude): number {
  return Math.max(0, DUEL_POINTS_BASE + ligne.faux);
}

export interface TermeDuBareme {
  quoi: string;
  /** Déjà écrit pour l'affichage : certains termes sont un intervalle, pas un nombre. */
  valeur: string;
  ton: "or" | "rouge" | "neutre";
  pourquoi: string;
}

export function termesDuBareme(): TermeDuBareme[] {
  const certitudes = echelleDeCertitude();
  const pire = Math.min(...certitudes.map((c) => c.faux));
  const mieux = Math.max(...certitudes.map((c) => c.juste));
  return [
    {
      quoi: "La base",
      valeur: `+${DUEL_POINTS_BASE}`,
      ton: "or",
      pourquoi: "Toute question à laquelle tu réponds, juste ou faux.",
    },
    {
      quoi: "La bonne réponse",
      valeur: `+${DUEL_POINTS_CORRECT}`,
      ton: "or",
      pourquoi: "S'ajoute à la base.",
    },
    {
      quoi: "Ta certitude",
      valeur: `${pire} à +${mieux}`,
      ton: "or",
      pourquoi: "La page suivante : c'est là que se joue le plus gros.",
    },
    {
      quoi: "La série",
      valeur: `+1 à +${DUEL_COMBO_MAX_BONUS}`,
      ton: "or",
      pourquoi: `Une bonne réponse d'affilée, plafonnée à ${DUEL_COMBO_MAX_BONUS}.`,
    },
    {
      quoi: "Le plus rapide",
      valeur: `+${DUEL_SPEED_BONUS}`,
      ton: "or",
      pourquoi: "Seulement quand vous avez juste tous les deux.",
    },
  ];
}

/** Ce que le retard coûte, à quelques instants choisis — de quoi montrer que la chute s'accélère. */
export function paliersDeSaignee(secondes: readonly number[]): { secondes: number; cout: number }[] {
  return secondes.map((s) => ({ secondes: s, cout: saigneePour(s * 1000) }));
}
