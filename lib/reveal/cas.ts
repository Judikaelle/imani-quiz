/**
 * Des parties fabriquées pour tomber sur un scénario précis.
 *
 * Le projecteur choisit son scénario d'après ce qui s'est passé — on ne le
 * demande pas. Pour régler « le pari perdu » il fallait donc randomiser
 * jusqu'à ce qu'il sorte, ce qui prend exactement le temps que le Banc est
 * censé faire gagner. Chaque cas ici est une partie construite pour
 * déclencher le sien.
 *
 * DEUX PIÈGES, ET LES DEUX ONT ÉTÉ VUS ROUGES.
 *
 * La dernière question d'un duel est toujours « la dernière » : un cas placé
 * en fin de partie devenait « verdict » quoi qu'on écrive. Chaque cas est donc
 * suivi d'une question de remplissage, sauf celui qui veut justement être le
 * dernier. `rang` dit laquelle regarder.
 *
 * Et le classement compte : « le déroulé ordinaire » virait au dépassement dès
 * que la question renversait la tête du duel. Les échauffements sont donc
 * calculés au barème (lib/duel/scoring.ts), pas choisis au jugé.
 *
 * Un test vérifie que chaque cas rend bien le scénario qu'il annonce — sans
 * quoi on réglerait consciencieusement les temps d'un scénario en en
 * regardant un autre, sans jamais s'en apercevoir.
 */
import type { ReglageJoueur, ReglageQuestion } from "@/lib/debug/reveal";
import type { Confidence } from "@/lib/quiz/confidence";

const j = (juste: boolean, confiance: Confidence, part: number): ReglageJoueur => ({
  juste,
  confiance,
  ms: Math.round(15_000 * part),
});

/** Une question de la partie fabriquée. `memeErreur` ne compte que si les deux se trompent. */
const q = (moi: ReglageJoueur, lui: ReglageJoueur, memeErreur = false): ReglageQuestion => ({ moi, lui, memeErreur });

/** Sans réponse : le chrono a fermé avant l'engagement. */
const muet: ReglageJoueur = { juste: false, confiance: "medium", ms: null };

/** Deux questions gagnées des deux côtés — de quoi ouvrir une série et un score. */
const ECHAUFFEMENT: ReglageQuestion[] = [
  q(j(true, "medium", 0.3), j(true, "medium", 0.45)),
  q(j(true, "medium", 0.35), j(true, "medium", 0.4)),
];

/** Moi devant, largement : de quoi qu'une question perdue ne renverse rien. */
const MOI_DEVANT: ReglageQuestion[] = [
  q(j(true, "medium", 0.3), j(false, "medium", 0.5)),
  q(j(true, "medium", 0.3), j(false, "medium", 0.5)),
];

/** L'adversaire devant de cinq points — un renversement à portée d'une question. */
const LUI_DEVANT: ReglageQuestion[] = [q(j(false, "medium", 0.5), j(true, "medium", 0.3))];

/** Une question sans histoire, posée après le cas pour qu'il ne soit pas le dernier. */
const REMPLISSAGE: ReglageQuestion = q(j(true, "medium", 0.4), j(true, "medium", 0.5));

export interface CasDuBanc {
  label: string;
  /** Le scénario que la question à regarder doit produire. */
  scenario: string;
  /** Le rang de cette question dans la partie fabriquée. */
  rang: number;
  partie: () => ReglageQuestion[];
}

function cas(label: string, scenario: string, question: ReglageQuestion, avant: ReglageQuestion[] = ECHAUFFEMENT): CasDuBanc {
  return { label, scenario, rang: avant.length, partie: () => [...avant, question, REMPLISSAGE] };
}

export const CAS = {
  "pari-perdu": cas("Le pari perdu", "pari-perdu", q(j(false, "certain", 0.25), j(true, "low", 0.6))),
  extremes: cas("Tout les oppose", "extremes", q(j(true, "certain", 0.3), j(false, "low", 0.55))),
  "aucun-ne-cede": cas("Aucun ne cède", "aucun-ne-cede", q(j(true, "certain", 0.25), j(true, "high", 0.5))),
  "la-chatte": cas("La chatte", "la-chatte", q(j(true, "low", 0.4), j(true, "unsure", 0.5))),
  "photo-finish": cas("Le duel serré", "photo-finish", q(j(true, "medium", 0.3), j(true, "high", 0.34))),
  // Même seconde ET même mise : plus rien ne les sépare avant le verdict.
  "photo-finish-2": cas("Le duel serré — à égalité", "photo-finish-2", q(j(true, "medium", 0.3), j(true, "medium", 0.34))),
  "meme-mise": cas("Même mise", "meme-mise", q(j(true, "medium", 0.3), j(false, "medium", 0.6))),
  desert: cas("Le désert — même erreur", "desert", q(j(false, "low", 0.5), j(false, "unsure", 0.6), true)),
  // Le même désert, aux réponses différentes : deux joueurs perdus chacun de
  // son côté, que le projecteur raconte l'un après l'autre.
  "desert-2": cas("Le désert — erreurs différentes", "desert-2", q(j(false, "low", 0.5), j(false, "unsure", 0.6))),
  "double-faute": cas("Double faute", "double-faute", q(j(false, "high", 0.3), j(false, "certain", 0.4))),
  // Le déroulé ordinaire ne tient que si la question ne renverse rien : d'où
  // l'échauffement qui met une avance confortable avant de la perdre.
  standard: cas("Le déroulé ordinaire", "standard", q(j(false, "medium", 0.4), j(true, "high", 0.5)), MOI_DEVANT),
  // Cinq points de retard, douze points repris : la tête change de main, et la
  // mise de l'adversaire reste sous le seuil qui en ferait un pari perdu.
  depassement: cas("Le dépassement", "depassement", q(j(true, "certain", 0.25), j(false, "medium", 0.6)), LUI_DEVANT),
  // « Le désert » veut dire que les deux se sont TROMPÉS. Une question que
  // personne n'engage n'est fausse pour personne : elle a son récit à elle
  // depuis qu'on a cessé de la dérouler comme une question ordinaire — trois
  // temps pleins pour une carte vide, alors que c'est le cas le plus coûteux
  // du barème.
  silence: cas("Le silence", "silence", q(muet, muet)),
  // Et l'abandon d'un seul : l'autre a joué, lui a laissé filer.
  forfait: cas("Le forfait", "forfait", q(j(true, "high", 0.3), muet)),
  // Une seule question, donc la dernière : c'est ce qui déclenche le sticker
  // d'annonce et la courbe de fin. Pas de remplissage, évidemment.
  verdict: {
    label: "La dernière",
    scenario: "verdict",
    rang: 2,
    partie: () => [...ECHAUFFEMENT, q(j(true, "medium", 0.3), j(false, "unsure", 0.6))],
  },
} satisfies Record<string, CasDuBanc>;

export type NomDeCas = keyof typeof CAS;
