import { MATCH_ROUND_COUNTS, MATCH_ROUND_QUESTION_COUNTS } from "@/lib/multi/match-format";

/**
 * Les crans des réglages d'une partie à plusieurs, et ce que l'hôte peut en
 * retoucher au salon.
 *
 * Les écrans de création les écrivaient chacun pour soi — `[10, 15, 20, 30]`
 * quatre fois. Le salon les reprend pour sa fenêtre « Modifier » : une
 * cinquième copie aurait fini par dériver, et l'on aurait proposé au salon un
 * temps que la création ne propose pas.
 *
 * Pur, sans base ni écran : importable d'un test comme d'un composant.
 */
export const CRANS: { questions: readonly number[]; temps: readonly number[]; vies: readonly number[] } = {
  questions: [5, 10, 15, 20],
  temps: [10, 15, 20, 30],
  vies: [1, 2, 3, 5],
};

/** Un réglage retouchable au salon : son nom, ses crans, sa valeur actuelle. */
export interface ReglageDuSalon {
  /** La clé sous laquelle la valeur repart au serveur. */
  cle: string;
  /** Le libellé visible, à gauche des crans. */
  nom: string;
  /** Le nom du groupe de crans, pour le lecteur d'écran. */
  etiquette: string;
  options: readonly number[];
  valeur: number;
  libelle?: (valeur: number) => string;
}

/**
 * Les crans, la valeur actuelle comprise.
 *
 * Une partie créée par le mode debug ou un parcours peut avoir trois
 * questions, ou un chrono de 25 s : sans ce cran de plus, la fenêtre
 * n'aurait rien d'allumé, et « Enregistrer » sans rien toucher aurait
 * changé une valeur que personne n'a choisie.
 */
export function cransAvec(options: readonly number[], valeur: number): number[] {
  return [...new Set([...options, valeur])].sort((a, b) => a - b);
}

const secondes = (v: number) => `${v} s`;

/** Une partie rapide : le nombre de questions et le temps. */
export function reglagesDePartieRapide({ questions, temps }: { questions: number; temps: number }): ReglageDuSalon[] {
  return [
    { cle: "questions", nom: "Questions", etiquette: "Questions", options: CRANS.questions, valeur: questions },
    { cle: "temps", nom: "Temps", etiquette: "Temps par question", options: CRANS.temps, valeur: temps, libelle: secondes },
  ];
}

/** Une royale : le temps et les vies — le nombre de questions n'y décide de rien. */
export function reglagesDeRoyale({ temps, vies }: { temps: number; vies: number }): ReglageDuSalon[] {
  return [
    { cle: "temps", nom: "Temps", etiquette: "Temps par question", options: CRANS.temps, valeur: temps, libelle: secondes },
    { cle: "vies", nom: "Vies", etiquette: "Vies au départ", options: CRANS.vies, valeur: vies },
  ];
}

/** Des Playoffs : le format, les questions par manche, le temps. */
export function reglagesDesPlayoffs({
  manches,
  questions,
  temps,
}: {
  manches: number;
  questions: number;
  temps: number;
}): ReglageDuSalon[] {
  return [
    { cle: "manches", nom: "Format", etiquette: "Format", options: MATCH_ROUND_COUNTS, valeur: manches, libelle: (v) => `BO${v}` },
    {
      cle: "questions",
      nom: "Questions",
      etiquette: "Questions par manche",
      options: MATCH_ROUND_QUESTION_COUNTS,
      valeur: questions,
    },
    { cle: "temps", nom: "Temps", etiquette: "Temps par question", options: CRANS.temps, valeur: temps, libelle: secondes },
  ];
}
