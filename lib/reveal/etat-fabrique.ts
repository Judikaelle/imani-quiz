import type { ComponentProps } from "react";
import type { DuelReveal } from "@/components/quiz/duel-reveal";
import type { DuelResultRow } from "@/lib/duel/queries";
import type { QuestionDuBanc } from "@/lib/reveal/partie-fabriquee";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * Un état de duel fabriqué, pour montrer le VRAI projecteur au Banc.
 *
 * Le Banc dessinait sa propre scène — des rectangles qui figurent les blocs
 * qu'on règle. C'était le choix le plus court, et il avait sa raison : ne pas
 * refaire ce que l'onglet Animations montre déjà. Mais on ne règle bien que
 * ce qu'on voit, et une maquette de scène ne dit pas ce que le projecteur
 * fera de ces durées.
 *
 * D'où cette conversion : le projecteur ne lit que sept champs d'un état de
 * duel, et aucun ne demande de base. On les fabrique, et le composant du jeu
 * s'affiche tel qu'il s'affichera en partie.
 *
 * La question est fabriquée elle aussi. Elle n'a pas à être vraie — le Banc
 * règle des durées et des tailles, pas du contenu — mais elle doit avoir la
 * forme d'une vraie, sinon le projecteur se replierait sur des cas vides et
 * montrerait autre chose que ce qu'il montrera.
 */

/**
 * Ce que le projecteur demande à l'état d'un duel, et rien de plus.
 *
 * Repris de son type à lui : le jour où il lira un champ de plus, c'est ici
 * que le compilateur le dira, plutôt qu'à l'écran.
 */
export type EtatDeBanc = ComponentProps<typeof DuelReveal>["state"];

export function questionFabriquee(enonce: string, id = "banc-q"): SessionQuestion {
  return {
    id,
    mode: "qcm",
    question: enonce,
    choices: ["Canberra", "Sydney", "Melbourne", "Brisbane"],
    answer: "Canberra",
    acceptedAnswers: null,
    explanation:
      "Canberra a été choisie en 1908 comme compromis entre Sydney et Melbourne, qui se disputaient le titre.",
    image: null,
    mnemonic: "Canberra : la capitale de compromis, entre les deux rivales.",
    choiceNotes: { Sydney: "La plus grande ville n'est pas la capitale." },
    documentId: "banc",
    documentTitle: "Banc d'essai",
    documentSlug: "banc",
  };
}

/**
 * La ligne de résultat d'une question du Banc.
 *
 * Les points viennent du vrai barème, déjà calculés par `fabriquerPartie` :
 * les recalculer ici ferait deux vérités pour un seul chiffre, et le Banc
 * réglerait un projecteur qui n'affiche pas les mêmes scores que le jeu.
 */
export function ligneDeResultat(q: QuestionDuBanc, enonce: string): DuelResultRow {
  const choixDe = (juste: boolean | null, question: SessionQuestion) =>
    juste === null ? null : juste ? question.answer : (question.choices?.[1] ?? null);
  const question = questionFabriquee(enonce);
  return {
    question,
    hostCorrect: q.facts.correctA,
    guestCorrect: q.facts.correctB,
    hostMs: q.facts.msA,
    guestMs: q.facts.msB,
    hostPoints: q.ptsMien,
    guestPoints: q.ptsSien,
    hostTotal: q.apresMien,
    guestTotal: q.apresSien,
    // Le détail terme à terme vient du vrai barème, comme les points : sans
    // lui le décompte du Banc s'affichait vide, et on ne pouvait pas régler le
    // pas d'une addition qui ne s'écrivait pas.
    hostBreakdown: q.detailMien,
    guestBreakdown: q.detailSien,
    hostConfidence: q.facts.stakeA,
    guestConfidence: q.facts.stakeB,
    hostChoice: choixDe(q.facts.correctA, question),
    guestChoice: choixDe(q.facts.correctB, question),
  };
}

/**
 * L'état complet, cadré sur la question qu'on règle.
 *
 * `revealElapsedMs` porte le curseur du Banc : c'est lui qui remplace
 * l'horloge partagée, et c'est tout ce qui sépare une scène qui se fait
 * défiler d'une scène qui joue toute seule.
 */
export function etatDeBanc(
  questions: QuestionDuBanc[],
  index: number,
  tMs: number,
  enonce: string,
  avatars: { mien: string | null; sien: string | null },
): EtatDeBanc {
  return {
    results: questions.map((q) => ligneDeResultat(q, enonce)),
    revealIndex: index,
    revealElapsedMs: tMs,
    // Aucun rythme imposé : le banc se fait défiler, et son curseur EST la
    // position. C'est le réglage de l'appareil qui vaut, comme partout où le
    // projecteur se regarde seul.
    revealTempo: null,
    myRevealVote: null,
    opponentRevealVote: null,
    hostAvatar: avatars.mien,
    guestAvatar: avatars.sien,
  };
}
